import { getNetworkKind, isOnline } from '@/features/connection/services/connectionStore';
import { fetchConversationsFromServer, fetchMessagesFromServer } from '@/features/chat/services/conversationService';
import { listDocuments } from '@/features/documents/services/documentService';
import { downloadDocumentForOffline } from '@/features/documents/services/documentFileService';
import type { DocumentFileKind } from '@/features/documents/models/documentFile.types';
import { getReference } from '@/features/references/services/referenceService';
import { listSpaces } from '@/features/spaces/services/spaceService';
import { isApiConfigured } from '@/shared/api/httpClient';
import { isOfflineStorageAvailable } from '../db/database';
import type { SyncBlockReason, SyncSnapshot, SyncStep, SyncStepKey, SyncTrigger } from '../models/offline.types';
import {
  conversationsNeedingMessages,
  markMessagesSynced,
  referencesCarriedByMessages,
  saveConversations,
  saveMessages,
} from '../repositories/chat';
import { documentsToDownload, markDownloaded } from '../repositories/documents';
import { cachedReferenceIds, isCompleteReference, saveReferences } from '../repositories/references';
import { offlineSpaceIds } from '../repositories/spaces';
import { removeFiles } from './offlineFiles';
import { getLastSyncAt, getWifiOnly, recordSync } from './settings';

// Moteur de synchronisation (cours, chap. 4 : « récupérer les données quand l'utilisateur est connecté
// et les sauvegarder dans la base locale »). Il est différentiel : il ne télécharge que ce qui a changé.
//
//   1. Espaces         : liste des espaces autorisés
//   2. Conversations   : liste + messages des conversations modifiées depuis la dernière fois
//   3. Documents       : fichiers des espaces choisis « hors ligne » (nouveaux ou dont la version a changé)
//   4. Références      : extraits cités par les réponses, pour les relire sans réseau

const STEP_ORDER: SyncStepKey[] = ['spaces', 'conversations', 'documents', 'references'];
const CONVERSATION_PAGE = 50;
const CONVERSATION_PAGES_MAX = 8;
const MESSAGE_SYNC_MAX = 40;
const MESSAGES_PER_CONVERSATION = 60;
const REFERENCE_FETCH_MAX = 150;
const AUTO_SYNC_EVERY_MS = 30 * 60 * 1000;

const emptyStep = (): SyncStep => ({ state: 'pending', done: 0, total: 0, detail: null });
const initialSteps = (): SyncSnapshot['steps'] => ({
  spaces: emptyStep(),
  conversations: emptyStep(),
  documents: emptyStep(),
  references: emptyStep(),
});

let snapshot: SyncSnapshot = {
  phase: 'idle',
  steps: initialSteps(),
  bytesDone: 0,
  bytesTotal: 0,
  currentFile: null,
  blockedReason: null,
  errorKind: null,
  lastSyncAt: null,
};
const listeners = new Set<() => void>();

export const getSyncSnapshot = () => snapshot;
export function subscribeSync(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function patch(change: Partial<SyncSnapshot>) {
  snapshot = { ...snapshot, ...change };
  listeners.forEach((listener) => listener());
}

function patchStep(key: SyncStepKey, change: Partial<SyncStep>) {
  patch({ steps: { ...snapshot.steps, [key]: { ...snapshot.steps[key], ...change } } });
}

export function syncLastSyncAt(at: string | null) {
  patch({ lastSyncAt: at });
}

// ---------- Pause / annulation ----------
class Cancelled extends Error {}
const control: { pause: boolean; cancel: boolean; abort: AbortController | null } = { pause: false, cancel: false, abort: null };
let running: Promise<void> | null = null;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function checkpoint(): Promise<void> {
  if (control.cancel) throw new Cancelled();
  if (control.pause) {
    patch({ phase: 'paused' });
    while (control.pause && !control.cancel) await sleep(250);
    if (control.cancel) throw new Cancelled();
    patch({ phase: 'running' });
  }
}

export function pauseSync(): void {
  if (!running || snapshot.phase !== 'running') return;
  control.pause = true;
  patch({ phase: 'pausing' }); // le fichier en cours se termine, puis la synchronisation s'arrête
}

export function resumeSync(): void {
  control.pause = false;
  if (snapshot.phase === 'paused' || snapshot.phase === 'pausing') patch({ phase: 'running' });
}

export function cancelSync(): void {
  if (!running) return;
  control.cancel = true;
  control.pause = false;
  control.abort?.abort();
}

export const isSyncRunning = () => running !== null;

// ---------- Règles de réseau ----------
function blockedReason(allowCellular: boolean): SyncBlockReason | null {
  if (!isOnline()) return 'offline';
  if (getWifiOnly() && !allowCellular) {
    const kind = getNetworkKind();
    if (kind === 'cellular') return 'wifi_only'; // « inconnu » est accepté : sans expo-network on ne peut pas savoir
  }
  return null;
}

export type SyncOptions = { trigger?: SyncTrigger; allowCellular?: boolean };

// Lance une synchronisation. Une seule à la fois ; renvoie la promesse en cours si elle tourne déjà.
export function startSync(options: SyncOptions = {}): Promise<void> {
  if (running) return running;
  const trigger = options.trigger ?? 'manual';
  const job = run(trigger, options.allowCellular ?? false).finally(() => {
    running = null;
    control.pause = false;
    control.cancel = false;
    control.abort = null;
  });
  running = job;
  return job;
}

// Synchronisation automatique (démarrage, retour au premier plan, retour du réseau) : seulement si la dernière
// est ancienne, et sans bruit si le réseau ne convient pas.
export function startAutoSync(options: { force?: boolean } = {}): Promise<void> {
  if (running || !isApiConfigured) return running ?? Promise.resolve();
  const last = getLastSyncAt();
  const stale = !last || Date.now() - Date.parse(last) > AUTO_SYNC_EVERY_MS;
  if (!options.force && !stale) return Promise.resolve();
  if (blockedReason(false)) return Promise.resolve();
  return startSync({ trigger: 'auto' });
}

async function run(trigger: SyncTrigger, allowCellular: boolean): Promise<void> {
  control.pause = false;
  control.cancel = false;
  control.abort = new AbortController();

  if (!isApiConfigured) return;
  if (!(await isOfflineStorageAvailable())) {
    patch({ ...fresh(), phase: 'blocked', blockedReason: 'storage_unavailable' });
    return;
  }
  const blocked = blockedReason(allowCellular);
  if (blocked) {
    if (trigger === 'manual') patch({ ...fresh(), phase: 'blocked', blockedReason: blocked });
    return;
  }

  patch({ ...fresh(), phase: 'running' });
  try {
    await stepSpaces();
    await stepConversations();
    await stepDocuments();
    await stepReferences();
    const at = new Date().toISOString();
    await recordSync(at);
    patch({ phase: 'done', currentFile: null, lastSyncAt: at });
  } catch (error) {
    if (error instanceof Cancelled) {
      patch({ phase: 'cancelled', currentFile: null });
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    const kind = /ENOSPC|no space|espace/i.test(message)
      ? 'storage'
      : (error as { kind?: string })?.kind === 'network' || !isOnline()
        ? 'network'
        : 'unknown';
    // L'étape en cours est marquée en erreur ; ce qui est déjà téléchargé reste utilisable.
    const failing = STEP_ORDER.find((key) => snapshot.steps[key].state === 'running');
    if (failing) patchStep(failing, { state: 'error' });
    patch({ phase: 'error', errorKind: kind, currentFile: null });
  }
}

const fresh = (): Partial<SyncSnapshot> => ({
  steps: initialSteps(),
  bytesDone: 0,
  bytesTotal: 0,
  currentFile: null,
  blockedReason: null,
  errorKind: null,
});

// ---------- 1. Espaces ----------
async function stepSpaces(): Promise<void> {
  await checkpoint();
  patchStep('spaces', { state: 'running' });
  const spaces = await listSpaces(); // enregistre aussi la liste dans la base locale
  patchStep('spaces', { state: 'done', done: spaces.length, total: spaces.length });
}

// ---------- 2. Conversations ----------
async function stepConversations(): Promise<void> {
  await checkpoint();
  patchStep('conversations', { state: 'running' });

  const all = [];
  let cursor: string | null = null;
  let pages = 0;
  do {
    const page = await fetchConversationsFromServer({ limit: CONVERSATION_PAGE, cursor });
    all.push(...page.items);
    cursor = page.nextCursor;
    pages += 1;
    await checkpoint();
  } while (cursor && pages < CONVERSATION_PAGES_MAX);
  // Liste complète reçue : les conversations supprimées ailleurs disparaissent aussi d'ici.
  await saveConversations(all, { replaceAll: cursor === null });

  const todo = await conversationsNeedingMessages(MESSAGE_SYNC_MAX);
  patchStep('conversations', { total: todo.length, done: 0 });
  for (const [index, conversation] of todo.entries()) {
    await checkpoint();
    const page = await fetchMessagesFromServer(conversation.id, { limit: MESSAGES_PER_CONVERSATION });
    await saveMessages(conversation.id, page.items);
    await markMessagesSynced(conversation.id);
    patchStep('conversations', { done: index + 1 });
  }
  patchStep('conversations', { state: 'done', done: todo.length, total: todo.length });
}

// ---------- 3. Documents ----------
const kindOf = (mimeType: string): DocumentFileKind => (mimeType.toLowerCase().includes('pdf') ? 'pdf' : 'image');

async function stepDocuments(): Promise<void> {
  await checkpoint();
  const spaceIds = await offlineSpaceIds();
  if (spaceIds.length === 0) {
    patchStep('documents', { state: 'skipped' });
    return;
  }
  patchStep('documents', { state: 'running' });

  // On liste d'abord (pour connaître le volume total), on télécharge ensuite.
  const todo = [];
  for (const spaceId of spaceIds) {
    await listDocuments(spaceId); // met à jour la liste locale (nouveaux documents, versions)
    for (const doc of await documentsToDownload(spaceId)) todo.push(doc);
  }
  const bytesTotal = todo.reduce((sum, doc) => sum + doc.sizeBytes, 0);
  patch({ bytesTotal, bytesDone: 0 });
  patchStep('documents', { total: todo.length, done: 0 });

  let finished = 0;
  let bytesDone = 0;
  let failures = 0;
  for (const doc of todo) {
    await checkpoint();
    patch({ currentFile: doc.name });
    try {
      const result = await downloadDocumentForOffline(
        { documentId: doc.id, spaceId: doc.spaceId, name: doc.name, kind: kindOf(doc.mimeType), version: doc.version ?? null },
        {
          signal: control.abort?.signal,
          onProgress: (ratio) => {
            if (ratio !== null) patch({ bytesDone: bytesDone + Math.round(ratio * doc.sizeBytes) });
          },
        },
      );
      const { replacedUri } = await markDownloaded(doc.id, {
        uri: result.uri,
        bytes: result.bytes || doc.sizeBytes,
        version: doc.version ?? null,
      });
      if (replacedUri) removeFiles([replacedUri]);
    } catch (error) {
      if (control.cancel) throw new Cancelled();
      const kind = (error as { kind?: string })?.kind;
      // Coupure ou disque plein : on arrête tout. Autre erreur (document retiré…) : on passe au suivant.
      if (kind === 'network' || !isOnline() || /ENOSPC|no space/i.test(String((error as Error)?.message))) throw error;
      failures += 1;
    }
    bytesDone += doc.sizeBytes;
    finished += 1;
    patch({ bytesDone });
    patchStep('documents', { done: finished });
  }
  patch({ currentFile: null });
  patchStep('documents', { state: failures > 0 && finished === failures ? 'error' : 'done', done: finished });
}

// ---------- 4. Références ----------
async function stepReferences(): Promise<void> {
  await checkpoint();
  patchStep('references', { state: 'running' });
  const carried = await referencesCarriedByMessages();
  // Beaucoup de réponses portent déjà l'extrait complet : on l'enregistre sans rien demander au serveur.
  await saveReferences(carried.filter(isCompleteReference));
  const have = await cachedReferenceIds();
  const missing = [...new Set(carried.map((reference) => reference.id))].filter((id) => !have.has(id)).slice(0, REFERENCE_FETCH_MAX);
  patchStep('references', { total: missing.length, done: 0 });

  let done = 0;
  for (const id of missing) {
    await checkpoint();
    try {
      await getReference(id); // l'enregistre dans la base locale
    } catch (error) {
      if ((error as { kind?: string })?.kind === 'network' || !isOnline()) throw error;
      // source supprimée ou droit retiré : on l'ignore
    }
    done += 1;
    patchStep('references', { done });
  }
  patchStep('references', { state: 'done', done: missing.length, total: missing.length });
}

// ---------- Avancement global (0 à 1), pour l'anneau de l'écran « Synchronisation » ----------
export function overallProgress(state: SyncSnapshot): number {
  if (state.phase === 'done') return 1;
  let sum = 0;
  for (const key of STEP_ORDER) {
    const step = state.steps[key];
    if (step.state === 'done' || step.state === 'skipped') sum += 1;
    else if (step.state === 'running' || step.state === 'error') {
      const fraction =
        key === 'documents' && state.bytesTotal > 0
          ? state.bytesDone / state.bytesTotal
          : step.total > 0
            ? step.done / step.total
            : 0;
      sum += Math.min(1, fraction);
    }
  }
  return sum / STEP_ORDER.length;
}
