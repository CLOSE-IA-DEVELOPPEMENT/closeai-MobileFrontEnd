// ---------- File d'attente ----------
export type PendingQuestionStatus = 'waiting' | 'sending' | 'failed';

export type PendingQuestion = {
  id: string;
  conversationId: string;
  spaceId: string | null;
  spaceName: string | null;
  question: string;
  language: string | null;
  createdAt: string;
  status: PendingQuestionStatus;
  attempts: number;
  lastError: string | null;
};

export type PendingActionKind = 'save' | 'unsave' | 'report' | 'hide_report';

export type ReportReason =
  | 'incorrect'
  | 'bad_source'
  | 'incomplete'
  | 'off_topic'
  | 'inappropriate'
  | 'other';

export type ReportPayload = { reason: ReportReason; comment: string };

export type PendingAction = {
  id: string;
  kind: PendingActionKind;
  targetId: string;
  payload: ReportPayload | null;
  createdAt: string;
  attempts: number;
};

export type OutboxCounts = { questions: number; actions: number; sending: number; failed: number };

// ---------- Synchronisation ----------
export type SyncStepKey = 'spaces' | 'conversations' | 'documents' | 'references';
export type SyncStepState = 'pending' | 'running' | 'done' | 'skipped' | 'error';
export type SyncStep = { state: SyncStepState; done: number; total: number; detail: string | null };

export type SyncPhase =
  | 'idle'
  | 'running'
  | 'pausing' // pause demandée : le fichier en cours se termine
  | 'paused'
  | 'done'
  | 'error'
  | 'cancelled'
  | 'blocked'; // impossible de démarrer (hors ligne, Wi-Fi requis)

export type SyncBlockReason = 'offline' | 'wifi_only' | 'storage_unavailable';

export type SyncSnapshot = {
  phase: SyncPhase;
  steps: Record<SyncStepKey, SyncStep>;
  bytesDone: number;
  bytesTotal: number;
  currentFile: string | null;
  blockedReason: SyncBlockReason | null;
  errorKind: 'network' | 'storage' | 'unknown' | null;
  lastSyncAt: string | null;
};

export type SyncTrigger = 'auto' | 'manual';

// ---------- Contenus gardés sur le téléphone ----------
export type OfflineSpaceInfo = {
  id: string;
  name: string;
  offline: boolean;
  documentCount: number;
  downloadedCount: number;
  bytes: number; // taille des fichiers téléchargés, sinon taille annoncée
  tone: number; // index de la couleur du dossier
};

export type StorageInfo = { usedBytes: number; limitBytes: number };

// ---------- Recherche ----------
export type SearchKind = 'document' | 'conversation' | 'message' | 'reference';

export type SearchHit = {
  kind: SearchKind;
  refId: string;
  spaceId: string | null;
  conversationId: string | null;
  title: string;
  // Extrait avec les mots trouvés entourés de HIT_START / HIT_END.
  snippet: string;
  extra: { mimeType?: string; version?: string | null; page?: number | null } | null;
};

export const HIT_START = '\u0001';
export const HIT_END = '\u0002';
