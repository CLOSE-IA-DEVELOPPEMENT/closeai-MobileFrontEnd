import type { Space } from '@/features/spaces/models/space.type';
import { parseGroupNames } from '@/shared/utils/groupNames';
import { db, transaction } from '../db/database';
import { unindexWhere } from './search';

type Row = {
  id: string;
  name: string;
  description: string;
  language: string;
  visibility: string;
  created_at: string;
  document_count: number | null;
  processing_count: number | null;
  offline: number;
  groups_json: string | null;
};

const toSpace = (row: Row): Space => ({
  id: row.id,
  name: row.name,
  description: row.description,
  language: row.language === 'en' ? 'en' : 'fr',
  visibility: row.visibility === 'private' || row.visibility === 'groups' ? row.visibility : 'school',
  createdAt: row.created_at,
  documentCount: row.document_count,
  processingCount: row.processing_count,
  groups: parseGroupNames(row.groups_json),
  availableOffline: row.offline === 1,
});

// Enregistre la liste reçue du serveur. Le choix « disponible hors ligne » de l'utilisateur est conservé.
// Les espaces qui ne sont plus renvoyés (supprimés ou droit retiré) disparaissent aussi du téléphone :
// la liste des fichiers à effacer est renvoyée à l'appelant.
export async function saveSpaces(spaces: Space[]): Promise<{ removedFileUris: string[] }> {
  const removedFileUris: string[] = [];
  await transaction(async (tx) => {
    const keep = spaces.map((space) => space.id);
    for (const [position, space] of spaces.entries()) {
      await tx.run(
        `INSERT INTO spaces(id, name, description, language, visibility, created_at, document_count, processing_count, position, groups_json)
         VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name, description = excluded.description, language = excluded.language,
           visibility = excluded.visibility, document_count = excluded.document_count,
           processing_count = excluded.processing_count, position = excluded.position,
           groups_json = excluded.groups_json`,
        [
          space.id,
          space.name,
          space.description,
          space.language,
          space.visibility,
          space.createdAt,
          space.documentCount,
          space.processingCount,
          position,
          JSON.stringify(space.groups ?? []),
        ],
      );
    }
    const stale = (await tx.all<{ id: string }>('SELECT id FROM spaces')).map((row) => row.id).filter((id) => !keep.includes(id));
    for (const id of stale) {
      const files = await tx.all<{ file_uri: string }>(
        'SELECT file_uri FROM documents WHERE space_id = ? AND file_uri IS NOT NULL',
        [id],
      );
      removedFileUris.push(...files.map((file) => file.file_uri));
      await tx.run('DELETE FROM documents WHERE space_id = ?', [id]);
      await tx.run('DELETE FROM spaces WHERE id = ?', [id]);
      await unindexWhere(tx, 'space_id', id);
    }
  });
  return { removedFileUris };
}

export async function listLocalSpaces(): Promise<Space[]> {
  const rows = await (await db()).all<Row>('SELECT * FROM spaces ORDER BY position, name');
  return rows.map(toSpace);
}

export async function getLocalSpace(id: string): Promise<Space | null> {
  const row = await (await db()).first<Row>('SELECT * FROM spaces WHERE id = ?', [id]);
  return row ? toSpace(row) : null;
}

export async function offlineSpaceIds(): Promise<string[]> {
  const rows = await (await db()).all<{ id: string }>('SELECT id FROM spaces WHERE offline = 1');
  return rows.map((row) => row.id);
}

export async function setSpaceOffline(id: string, offline: boolean): Promise<void> {
  await (await db()).run('UPDATE spaces SET offline = ? WHERE id = ?', [offline ? 1 : 0, id]);
}

export async function clearAllOfflineFlags(): Promise<void> {
  await (await db()).run('UPDATE spaces SET offline = 0');
}

export async function countOfflineSpaces(): Promise<number> {
  const row = await (await db()).first<{ n: number }>('SELECT COUNT(*) AS n FROM spaces WHERE offline = 1');
  return row?.n ?? 0;
}
