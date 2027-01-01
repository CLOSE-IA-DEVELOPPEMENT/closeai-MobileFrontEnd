import { db, isOfflineStorageAvailable } from '@/features/offline/db/database';
import type { ActivityKind, ActivityTarget, HistoryItem } from '../models/history.types';

// Journal des consultations gardé sur le téléphone (documents ouverts, recherches, scans, codes QR).
// Si la base locale n'est pas disponible, un journal en mémoire prend le relais pour la session.

const MAX_ROWS = 300;
const DEDUPE_WINDOW_MS = 10 * 60 * 1000;

type Row = { id: string; kind: string; title: string; subtitle: string | null; target: string | null; created_at: string };

let memory: HistoryItem[] = [];
let listeners = new Set<() => void>();
let version = 0;

export function subscribeActivity(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export const activityVersion = () => version;
const changed = () => {
  version += 1;
  listeners.forEach((listener) => listener());
};

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function toItem(row: Row): HistoryItem | null {
  if (!['document', 'search', 'scan', 'qr'].includes(row.kind)) return null;
  let target: ActivityTarget | null = null;
  try {
    target = row.target ? (JSON.parse(row.target) as ActivityTarget) : null;
  } catch {
    target = null;
  }
  if (!target) return null;
  return { id: `a-${row.id}`, kind: row.kind as ActivityKind, title: row.title, subtitle: row.subtitle, at: row.created_at, target };
}

export async function logActivity(entry: {
  kind: ActivityKind;
  title: string;
  subtitle?: string | null;
  target: ActivityTarget;
}): Promise<void> {
  const title = entry.title.trim();
  if (!title) return;
  const now = new Date().toISOString();
  const subtitle = entry.subtitle?.trim() || null;
  try {
    if (await isOfflineStorageAvailable()) {
      const executor = await db();
      // Même élément consulté plusieurs fois de suite : on rafraîchit l'heure au lieu d'ajouter une ligne.
      const recent = await executor.first<{ id: string }>(
        'SELECT id FROM activity WHERE kind = ? AND title = ? AND created_at > ? ORDER BY created_at DESC LIMIT 1',
        [entry.kind, title, new Date(Date.now() - DEDUPE_WINDOW_MS).toISOString()],
      );
      if (recent) {
        await executor.run('UPDATE activity SET created_at = ?, subtitle = ?, target = ? WHERE id = ?', [
          now,
          subtitle,
          JSON.stringify(entry.target),
          recent.id,
        ]);
      } else {
        await executor.run('INSERT INTO activity(id, kind, title, subtitle, target, created_at) VALUES(?, ?, ?, ?, ?, ?)', [
          newId(),
          entry.kind,
          title,
          subtitle,
          JSON.stringify(entry.target),
          now,
        ]);
        await executor.run(
          'DELETE FROM activity WHERE id NOT IN (SELECT id FROM activity ORDER BY created_at DESC LIMIT ?)',
          [MAX_ROWS],
        );
      }
    } else {
      const index = memory.findIndex((item) => item.kind === entry.kind && item.title === title && Date.now() - new Date(item.at).getTime() < DEDUPE_WINDOW_MS);
      const item: HistoryItem = { id: index >= 0 ? memory[index].id : `m-${newId()}`, kind: entry.kind, title, subtitle, at: now, target: entry.target };
      memory = [item, ...memory.filter((_, i) => i !== index)].slice(0, MAX_ROWS);
    }
    changed();
  } catch (error) {
    if (__DEV__) console.warn('[history] journal non écrit', error);
  }
}

export async function listActivity(limit = 200): Promise<HistoryItem[]> {
  if (!(await isOfflineStorageAvailable())) return memory.slice(0, limit);
  const executor = await db();
  const rows = await executor.all<Row>('SELECT id, kind, title, subtitle, target, created_at FROM activity ORDER BY created_at DESC LIMIT ?', [limit]);
  return rows.map(toItem).filter((item): item is HistoryItem => item !== null);
}

export async function removeActivity(id: string): Promise<void> {
  if (!(await isOfflineStorageAvailable())) {
    memory = memory.filter((item) => item.id !== id);
  } else {
    await (await db()).run('DELETE FROM activity WHERE id = ?', [id.replace(/^a-/, '')]);
  }
  changed();
}

export async function clearActivity(): Promise<void> {
  memory = [];
  if (await isOfflineStorageAvailable()) await (await db()).run('DELETE FROM activity');
  changed();
}
