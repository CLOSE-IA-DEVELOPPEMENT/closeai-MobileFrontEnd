import type { Reference } from '@/features/references/models/reference.type';
import { db, transaction } from '../db/database';
import { nowIso } from './ids';
import { indexItem } from './search';

// Une source est « complète » quand elle contient de quoi s'afficher sans le serveur.
export function isCompleteReference(value: Partial<Reference> | null | undefined): value is Reference {
  return Boolean(value && value.id && value.documentId && typeof value.excerpt === 'string' && value.documentName);
}

export async function saveReferences(references: Reference[]): Promise<void> {
  const complete = references.filter(isCompleteReference);
  if (complete.length === 0) return;
  await transaction(async (tx) => {
    for (const reference of complete) {
      await tx.run(
        `INSERT INTO reference_cache(id, json, fetched_at) VALUES(?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET json = excluded.json, fetched_at = excluded.fetched_at`,
        [reference.id, JSON.stringify(reference), nowIso()],
      );
      await indexItem(tx, {
        kind: 'reference',
        refId: reference.id,
        spaceId: reference.spaceId || null,
        title: reference.documentName,
        body: reference.excerpt,
      });
    }
  });
}

export async function getLocalReference(id: string): Promise<Reference | null> {
  const row = await (await db()).first<{ json: string }>('SELECT json FROM reference_cache WHERE id = ?', [id]);
  if (!row) return null;
  try {
    return JSON.parse(row.json) as Reference;
  } catch {
    return null;
  }
}

export async function cachedReferenceIds(): Promise<Set<string>> {
  const rows = await (await db()).all<{ id: string }>('SELECT id FROM reference_cache');
  return new Set(rows.map((row) => row.id));
}
