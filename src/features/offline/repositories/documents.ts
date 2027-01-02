import type { DocumentItem, DocumentStatus } from '@/features/documents/models/document.type';
import { parseGroupNames } from '@/shared/utils/groupNames';
import { db, transaction } from '../db/database';
import { indexItem, unindex } from './search';

type Row = {
  id: string;
  space_id: string;
  name: string;
  mime_type: string;
  size_bytes: number;
  status: string;
  created_at: string;
  version: string | null;
  file_uri: string | null;
  file_bytes: number;
  file_version: string | null;
  groups_json: string | null;
};

const toDocument = (row: Row): DocumentItem => ({
  id: row.id,
  spaceId: row.space_id,
  name: row.name,
  mimeType: row.mime_type,
  sizeBytes: row.size_bytes,
  status: row.status as DocumentStatus,
  createdAt: row.created_at,
  version: row.version,
  availableOffline: row.file_uri !== null,
  groups: parseGroupNames(row.groups_json),
});

// Remplace la liste des documents d'un espace par celle du serveur.
// Les fichiers déjà téléchargés sont gardés ; ceux des documents disparus sont à effacer (renvoyés).
export async function saveDocuments(spaceId: string, documents: DocumentItem[]): Promise<{ removedFileUris: string[] }> {
  const removedFileUris: string[] = [];
  await transaction(async (tx) => {
    const spaceName =
      (await tx.first<{ name: string }>('SELECT name FROM spaces WHERE id = ?', [spaceId]))?.name ?? '';
    for (const doc of documents) {
      await tx.run(
        `INSERT INTO documents(id, space_id, name, mime_type, size_bytes, status, created_at, version, groups_json)
         VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           space_id = excluded.space_id, name = excluded.name, mime_type = excluded.mime_type,
           size_bytes = excluded.size_bytes, status = excluded.status, created_at = excluded.created_at,
           version = COALESCE(excluded.version, documents.version),
           groups_json = excluded.groups_json`,
        [doc.id, spaceId, doc.name, doc.mimeType, doc.sizeBytes, doc.status, doc.createdAt, doc.version ?? null, JSON.stringify(doc.groups ?? [])],
      );
      await indexItem(tx, { kind: 'document', refId: doc.id, spaceId, title: doc.name, body: spaceName });
    }
    const known = new Set(documents.map((doc) => doc.id));
    const local = await tx.all<{ id: string; file_uri: string | null }>(
      'SELECT id, file_uri FROM documents WHERE space_id = ?',
      [spaceId],
    );
    for (const row of local) {
      if (known.has(row.id)) continue;
      if (row.file_uri) removedFileUris.push(row.file_uri);
      await tx.run('DELETE FROM documents WHERE id = ?', [row.id]);
      await unindex(tx, 'document', row.id);
    }
  });
  return { removedFileUris };
}

export async function listLocalDocuments(spaceId: string): Promise<DocumentItem[]> {
  const rows = await (await db()).all<Row>('SELECT * FROM documents WHERE space_id = ? ORDER BY created_at DESC', [spaceId]);
  return rows.map(toDocument);
}

export async function getLocalDocument(id: string): Promise<(DocumentItem & { fileUri: string | null; fileVersion: string | null }) | null> {
  const row = await (await db()).first<Row>('SELECT * FROM documents WHERE id = ?', [id]);
  return row ? { ...toDocument(row), fileUri: row.file_uri, fileVersion: row.file_version } : null;
}

// Documents d'un espace à télécharger : prêts (« available ») et sans fichier, ou dont la version a changé.
export async function documentsToDownload(spaceId: string): Promise<DocumentItem[]> {
  const rows = await (await db()).all<Row>(
    `SELECT * FROM documents
      WHERE space_id = ? AND status = 'available'
        AND (file_uri IS NULL
             OR (version IS NOT NULL AND file_version IS NOT NULL AND version <> file_version))`,
    [spaceId],
  );
  return rows.map(toDocument);
}

export async function markDownloaded(
  id: string,
  file: { uri: string; bytes: number; version: string | null },
): Promise<{ replacedUri: string | null }> {
  const executor = await db();
  const before = await executor.first<{ file_uri: string | null }>('SELECT file_uri FROM documents WHERE id = ?', [id]);
  await executor.run(
    `UPDATE documents SET file_uri = ?, file_bytes = ?, file_version = ?, downloaded_at = ? WHERE id = ?`,
    [file.uri, file.bytes, file.version, new Date().toISOString(), id],
  );
  return { replacedUri: before?.file_uri && before.file_uri !== file.uri ? before.file_uri : null };
}

// Retire les fichiers (d'un espace ou de tous) ; renvoie les adresses à effacer du disque.
export async function detachFiles(spaceId?: string): Promise<string[]> {
  const executor = await db();
  const rows = await executor.all<{ file_uri: string }>(
    `SELECT file_uri FROM documents WHERE file_uri IS NOT NULL${spaceId ? ' AND space_id = ?' : ''}`,
    spaceId ? [spaceId] : [],
  );
  await executor.run(
    `UPDATE documents SET file_uri = NULL, file_bytes = 0, file_version = NULL, downloaded_at = NULL
      WHERE file_uri IS NOT NULL${spaceId ? ' AND space_id = ?' : ''}`,
    spaceId ? [spaceId] : [],
  );
  return rows.map((row) => row.file_uri);
}

export async function downloadedBytes(): Promise<number> {
  const row = await (await db()).first<{ total: number | null }>('SELECT SUM(file_bytes) AS total FROM documents');
  return row?.total ?? 0;
}

export async function allFileUris(): Promise<string[]> {
  const rows = await (await db()).all<{ file_uri: string }>('SELECT file_uri FROM documents WHERE file_uri IS NOT NULL');
  return rows.map((row) => row.file_uri);
}

export type SpaceDocumentStats = { spaceId: string; total: number; downloaded: number; bytes: number };

export async function statsBySpace(): Promise<SpaceDocumentStats[]> {
  const rows = await (await db()).all<{ space_id: string; total: number; downloaded: number; bytes: number }>(
    `SELECT space_id,
            COUNT(*) AS total,
            SUM(CASE WHEN file_uri IS NOT NULL THEN 1 ELSE 0 END) AS downloaded,
            SUM(CASE WHEN file_uri IS NOT NULL THEN file_bytes ELSE size_bytes END) AS bytes
       FROM documents GROUP BY space_id`,
  );
  return rows.map((row) => ({ spaceId: row.space_id, total: row.total, downloaded: row.downloaded ?? 0, bytes: row.bytes ?? 0 }));
}
