import { db, isFullTextSearchAvailable, type Executor } from '../db/database';
import { HIT_END, HIT_START, type SearchHit, type SearchKind } from '../models/offline.types';

type Item = {
  kind: SearchKind;
  refId: string;
  spaceId?: string | null;
  convId?: string | null;
  title: string;
  body?: string;
};

// Ajoute ou met à jour un élément consultable. Les déclencheurs SQL tiennent l'index FTS à jour.
export async function indexItem(executor: Executor, item: Item): Promise<void> {
  if (!isFullTextSearchAvailable() && !(await hasSearchTable(executor))) return;
  await executor.run(
    `INSERT INTO search_items(kind, ref_id, space_id, conv_id, title, body)
     VALUES(?, ?, ?, ?, ?, ?)
     ON CONFLICT(kind, ref_id) DO UPDATE SET
       space_id = excluded.space_id, conv_id = excluded.conv_id,
       title = excluded.title, body = excluded.body`,
    [item.kind, item.refId, item.spaceId ?? null, item.convId ?? null, item.title, item.body ?? ''],
  );
}

let searchTable: boolean | null = null;
async function hasSearchTable(executor: Executor): Promise<boolean> {
  if (searchTable === null) {
    const row = await executor.first<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'search_items'",
    );
    searchTable = Boolean(row);
  }
  return searchTable;
}

export async function unindex(executor: Executor, kind: SearchKind, refId: string): Promise<void> {
  if (!(await hasSearchTable(executor))) return;
  await executor.run('DELETE FROM search_items WHERE kind = ? AND ref_id = ?', [kind, refId]);
}

export async function unindexWhere(
  executor: Executor,
  column: 'space_id' | 'conv_id',
  value: string,
  kind?: SearchKind,
): Promise<void> {
  if (!(await hasSearchTable(executor))) return;
  await executor.run(
    `DELETE FROM search_items WHERE ${column} = ?${kind ? ' AND kind = ?' : ''}`,
    kind ? [value, kind] : [value],
  );
}

// « règle d'absence » → "regle"* AND "absence"* : chaque mot est cherché comme début de mot.
export function toMatchQuery(text: string): string {
  const words = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 0)
    .slice(0, 8);
  return words.map((word) => `"${word}"*`).join(' ');
}

type Row = {
  kind: SearchKind;
  ref_id: string;
  space_id: string | null;
  conv_id: string | null;
  title: string;
  snippet: string | null;
  body?: string;
};

export async function searchLocal(
  text: string,
  options: { spaceId?: string | null; limit?: number } = {},
): Promise<SearchHit[]> {
  const executor = await db();
  if (!(await hasSearchTable(executor))) return [];
  const limit = options.limit ?? 40;
  const spaceFilter = options.spaceId ? ' AND i.space_id = ?' : '';
  const spaceParams = options.spaceId ? [options.spaceId] : [];

  let rows: Row[] = [];
  const match = toMatchQuery(text);
  if (!match) return [];

  if (isFullTextSearchAvailable()) {
    try {
      rows = await executor.all<Row>(
        `SELECT i.kind, i.ref_id, i.space_id, i.conv_id, i.title,
                snippet(search_fts, 1, '${HIT_START}', '${HIT_END}', '…', 14) AS snippet
           FROM search_fts
           JOIN search_items i ON i.id = search_fts.rowid
          WHERE search_fts MATCH ?${spaceFilter}
          ORDER BY bm25(search_fts, 6.0, 1.0)
          LIMIT ?`,
        [match, ...spaceParams, limit],
      );
    } catch {
      rows = [];
    }
  } else {
    const like = `%${text.trim().replace(/[%_]/g, '')}%`;
    rows = await executor.all<Row>(
      `SELECT i.kind, i.ref_id, i.space_id, i.conv_id, i.title, substr(i.body, 1, 160) AS snippet
         FROM search_items i
        WHERE (i.title LIKE ? OR i.body LIKE ?)${spaceFilter}
        LIMIT ?`,
      [like, like, ...spaceParams, limit],
    );
  }

  // Si le titre seul correspond, le corps peut être vide : on montre alors le titre mis en évidence côté écran.
  const hits: SearchHit[] = [];
  for (const row of rows) {
    hits.push({
      kind: row.kind,
      refId: row.ref_id,
      spaceId: row.space_id,
      conversationId: row.conv_id,
      title: row.title,
      snippet: row.snippet ?? '',
      extra: null,
    });
  }
  return hits;
}
