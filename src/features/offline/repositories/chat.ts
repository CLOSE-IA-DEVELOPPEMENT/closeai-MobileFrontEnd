import type { Conversation, Message, MessageReport, ReportedAnswer } from '@/features/chat/models/chat.types';
import type { Reference } from '@/features/references/models/reference.type';
import { db, transaction, type Executor } from '../db/database';
import { LOCAL_CONVERSATION_PREFIX, newLocalId, nowIso } from './ids';
import { indexItem, unindex, unindexWhere } from './search';

type ConversationRow = {
  id: string;
  title: string;
  space_id: string | null;
  space_name: string | null;
  created_at: string;
  updated_at: string;
  last_preview: string | null;
};

type MessageRow = {
  id: string;
  conversation_id: string;
  role: string;
  content: string;
  status: string;
  refs_json: string;
  saved: number;
  report_json: string | null;
  created_at: string;
};

const toConversation = (row: ConversationRow): Conversation => ({
  id: row.id,
  title: row.title,
  spaceId: row.space_id,
  spaceName: row.space_name,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  lastMessagePreview: row.last_preview,
});

function parseReferences(json: string): Reference[] {
  try {
    const value: unknown = JSON.parse(json);
    return Array.isArray(value) ? (value as Reference[]) : [];
  } catch {
    return [];
  }
}

function parseReport(json: string | null): MessageReport | null {
  if (!json) return null;
  try {
    return JSON.parse(json) as MessageReport;
  } catch {
    return null;
  }
}

const toMessage = (row: MessageRow): Message => ({
  id: row.id,
  conversationId: row.conversation_id,
  role: row.role === 'user' ? 'user' : 'assistant',
  content: row.content,
  status: row.status === 'insufficient' || row.status === 'error' ? row.status : 'done',
  references: parseReferences(row.refs_json),
  saved: row.saved === 1,
  report: parseReport(row.report_json),
  createdAt: row.created_at,
});

// ---------- Identifiants provisoires ----------
export async function resolveConversationId(id: string): Promise<string> {
  if (!id.startsWith(`${LOCAL_CONVERSATION_PREFIX}_`)) return id;
  const row = await (await db()).first<{ remote_id: string }>('SELECT remote_id FROM id_alias WHERE local_id = ?', [id]);
  return row?.remote_id ?? id;
}

// ---------- Conversations ----------
async function upsertConversation(tx: Executor, conversation: Conversation, isLocal = false): Promise<void> {
  await tx.run(
    `INSERT INTO conversations(id, title, space_id, space_name, created_at, updated_at, last_preview, is_local)
     VALUES(?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       title = excluded.title, space_id = excluded.space_id, space_name = excluded.space_name,
       updated_at = excluded.updated_at, last_preview = COALESCE(excluded.last_preview, conversations.last_preview),
       is_local = excluded.is_local`,
    [
      conversation.id,
      conversation.title,
      conversation.spaceId,
      conversation.spaceName,
      conversation.createdAt,
      conversation.updatedAt,
      conversation.lastMessagePreview,
      isLocal ? 1 : 0,
    ],
  );
  await indexItem(tx, {
    kind: 'conversation',
    refId: conversation.id,
    spaceId: conversation.spaceId,
    convId: conversation.id,
    title: conversation.title,
    body: conversation.spaceName ?? '',
  });
}

// replaceAll : la liste reçue est complète (toutes les pages) ; les conversations disparues du serveur
// sont retirées du téléphone. Les conversations créées hors ligne (is_local) ne sont jamais touchées.
export async function saveConversations(items: Conversation[], options: { replaceAll?: boolean } = {}): Promise<void> {
  await transaction(async (tx) => {
    for (const conversation of items) await upsertConversation(tx, conversation);
    if (!options.replaceAll) return;
    const keep = new Set(items.map((item) => item.id));
    const local = await tx.all<{ id: string }>('SELECT id FROM conversations WHERE is_local = 0');
    for (const row of local) {
      if (keep.has(row.id)) continue;
      await removeConversationRows(tx, row.id);
    }
  });
}

async function removeConversationRows(tx: Executor, id: string): Promise<void> {
  await tx.run('DELETE FROM messages WHERE conversation_id = ?', [id]);
  await tx.run('DELETE FROM conversations WHERE id = ?', [id]);
  await tx.run('DELETE FROM pending_questions WHERE conversation_id = ?', [id]);
  await unindexWhere(tx, 'conv_id', id);
}

export async function listLocalConversations(limit: number, offset: number): Promise<{ items: Conversation[]; total: number }> {
  const executor = await db();
  const rows = await executor.all<ConversationRow>(
    'SELECT * FROM conversations ORDER BY updated_at DESC LIMIT ? OFFSET ?',
    [limit, offset],
  );
  const total = (await executor.first<{ n: number }>('SELECT COUNT(*) AS n FROM conversations'))?.n ?? 0;
  return { items: rows.map(toConversation), total };
}

export async function countLocalConversations(): Promise<number> {
  return (await (await db()).first<{ n: number }>('SELECT COUNT(*) AS n FROM conversations'))?.n ?? 0;
}

export async function getLocalConversation(id: string): Promise<Conversation | null> {
  const row = await (await db()).first<ConversationRow>('SELECT * FROM conversations WHERE id = ?', [id]);
  return row ? toConversation(row) : null;
}

export async function isLocalOnlyConversation(id: string): Promise<boolean> {
  const row = await (await db()).first<{ is_local: number }>('SELECT is_local FROM conversations WHERE id = ?', [id]);
  return row?.is_local === 1;
}

// Conversation créée hors ligne : visible dans la liste, créée sur le serveur au retour du réseau.
export async function createLocalConversation(spaceId: string | null, spaceName: string | null, title: string): Promise<Conversation> {
  const now = nowIso();
  const conversation: Conversation = {
    id: newLocalId(LOCAL_CONVERSATION_PREFIX),
    title,
    spaceId,
    spaceName,
    createdAt: now,
    updatedAt: now,
    lastMessagePreview: null,
  };
  await transaction((tx) => upsertConversation(tx, conversation, true));
  return conversation;
}

export async function patchLocalConversation(
  id: string,
  patch: { title?: string; spaceId?: string | null; spaceName?: string | null; preview?: string | null; touch?: boolean },
): Promise<Conversation | null> {
  const executor = await db();
  const current = await executor.first<ConversationRow>('SELECT * FROM conversations WHERE id = ?', [id]);
  if (!current) return null;
  const next: ConversationRow = {
    ...current,
    title: patch.title ?? current.title,
    space_id: patch.spaceId === undefined ? current.space_id : patch.spaceId,
    space_name: patch.spaceName === undefined ? current.space_name : patch.spaceName,
    last_preview: patch.preview === undefined ? current.last_preview : patch.preview,
    updated_at: patch.touch ? nowIso() : current.updated_at,
  };
  await executor.run(
    'UPDATE conversations SET title = ?, space_id = ?, space_name = ?, last_preview = ?, updated_at = ? WHERE id = ?',
    [next.title, next.space_id, next.space_name, next.last_preview, next.updated_at, id],
  );
  if (patch.title !== undefined || patch.spaceId !== undefined) {
    await indexItem(executor, {
      kind: 'conversation',
      refId: id,
      spaceId: next.space_id,
      convId: id,
      title: next.title,
      body: next.space_name ?? '',
    });
  }
  return toConversation(next);
}

export async function deleteLocalConversation(id: string): Promise<void> {
  await transaction((tx) => removeConversationRows(tx, id));
}

// La conversation créée hors ligne existe maintenant sur le serveur : on remplace son identifiant partout.
export async function promoteConversation(localId: string, remote: Conversation): Promise<void> {
  await transaction(async (tx) => {
    await tx.run('INSERT OR REPLACE INTO id_alias(local_id, remote_id) VALUES(?, ?)', [localId, remote.id]);
    await tx.run('UPDATE messages SET conversation_id = ? WHERE conversation_id = ?', [remote.id, localId]);
    await tx.run('UPDATE pending_questions SET conversation_id = ? WHERE conversation_id = ?', [remote.id, localId]);
    await tx.run('DELETE FROM conversations WHERE id = ?', [localId]);
    await unindexWhere(tx, 'conv_id', localId);
    await upsertConversation(tx, remote, false);
  });
}

export async function conversationsNeedingMessages(limit: number): Promise<Conversation[]> {
  const rows = await (await db()).all<ConversationRow>(
    `SELECT * FROM conversations
      WHERE is_local = 0 AND (messages_synced_at IS NULL OR messages_synced_at < updated_at)
      ORDER BY updated_at DESC LIMIT ?`,
    [limit],
  );
  return rows.map(toConversation);
}

export async function markMessagesSynced(id: string): Promise<void> {
  await (await db()).run('UPDATE conversations SET messages_synced_at = ? WHERE id = ?', [nowIso(), id]);
}

// ---------- Messages ----------
export async function saveMessages(conversationId: string, messages: Message[]): Promise<void> {
  if (messages.length === 0) return;
  await transaction(async (tx) => {
    const conversation = await tx.first<{ title: string; space_id: string | null }>(
      'SELECT title, space_id FROM conversations WHERE id = ?',
      [conversationId],
    );
    for (const message of messages) {
      await tx.run(
        `INSERT INTO messages(id, conversation_id, role, content, status, refs_json, saved, report_json, created_at)
         VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           content = excluded.content, status = excluded.status, refs_json = excluded.refs_json,
           saved = CASE WHEN ? THEN excluded.saved ELSE messages.saved END,
           report_json = CASE WHEN ? THEN excluded.report_json ELSE messages.report_json END`,
        [
          message.id,
          conversationId,
          message.role,
          message.content,
          message.status,
          JSON.stringify(message.references ?? []),
          message.saved ? 1 : 0,
          message.report ? JSON.stringify(message.report) : null,
          message.createdAt,
          typeof message.saved === 'boolean' ? 1 : 0,
          message.report !== undefined ? 1 : 0,
        ],
      );
      if (message.content.trim() !== '') {
        await indexItem(tx, {
          kind: 'message',
          refId: message.id,
          spaceId: conversation?.space_id ?? null,
          convId: conversationId,
          title: conversation?.title ?? '',
          body: message.content,
        });
      }
    }
  });
}

export async function listLocalMessages(
  conversationId: string,
  limit: number,
  offset: number,
): Promise<{ items: Message[]; total: number }> {
  const executor = await db();
  const rows = await executor.all<MessageRow>(
    'SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at DESC, rowid DESC LIMIT ? OFFSET ?',
    [conversationId, limit, offset],
  );
  const total =
    (await executor.first<{ n: number }>('SELECT COUNT(*) AS n FROM messages WHERE conversation_id = ?', [conversationId]))?.n ?? 0;
  return { items: rows.reverse().map(toMessage), total };
}

export async function setLocalSaved(messageId: string, saved: boolean): Promise<void> {
  await (await db()).run('UPDATE messages SET saved = ? WHERE id = ?', [saved ? 1 : 0, messageId]);
}

export async function listLocalSaved(limit: number, offset: number): Promise<{ items: Message[]; total: number }> {
  const executor = await db();
  const rows = await executor.all<MessageRow>(
    'SELECT * FROM messages WHERE saved = 1 ORDER BY created_at DESC LIMIT ? OFFSET ?',
    [limit, offset],
  );
  const total = (await executor.first<{ n: number }>('SELECT COUNT(*) AS n FROM messages WHERE saved = 1'))?.n ?? 0;
  return { items: rows.map(toMessage), total };
}

// ---------- Signalements ----------
export async function setLocalReport(messageId: string, report: MessageReport): Promise<void> {
  await (await db()).run('UPDATE messages SET report_json = ? WHERE id = ?', [JSON.stringify(report), messageId]);
}

export async function hideLocalReport(messageId: string, hidden: boolean): Promise<void> {
  await (await db()).run(
    `UPDATE messages SET report_json = json_set(report_json, '$.hidden', json(?))
      WHERE id = ? AND report_json IS NOT NULL`,
    [hidden ? 'true' : 'false', messageId],
  );
}

// Retraits faits hors ligne, pas encore envoyés : le serveur renvoie encore ces signalements.
export async function reportsWaitingToHide(): Promise<string[]> {
  const rows = await (await db()).all<{ target_id: string }>(
    `SELECT target_id FROM pending_actions WHERE kind = 'hide_report'`,
  );
  return rows.map((row) => row.target_id);
}

// La liste du serveur est complète : un signalement retiré par l'administration disparaît aussi du téléphone.
// Ceux qui attendent le réseau, ou que l'étudiant a retirés de sa liste, sont gardés.
export async function forgetReportsExcept(ids: string[]): Promise<void> {
  const marks = ids.map(() => '?').join(', ');
  await (await db()).run(
    `UPDATE messages SET report_json = NULL
      WHERE report_json IS NOT NULL
        AND id NOT IN (SELECT target_id FROM pending_actions WHERE kind = 'report')
        AND json_extract(report_json, '$.hidden') IS NOT 1
        ${ids.length > 0 ? `AND id NOT IN (${marks})` : ''}`,
    ids,
  );
}

export async function listLocalReports(): Promise<ReportedAnswer[]> {
  const rows = await (await db()).all<MessageRow & { question: string | null; conversation_title: string | null }>(
    `SELECT m.*, c.title AS conversation_title,
            (SELECT q.content FROM messages q
              WHERE q.conversation_id = m.conversation_id AND q.role = 'user' AND q.created_at < m.created_at
              ORDER BY q.created_at DESC LIMIT 1) AS question
       FROM messages m LEFT JOIN conversations c ON c.id = m.conversation_id
      WHERE m.report_json IS NOT NULL`,
  );
  return rows
    .flatMap((row) => {
      const report = parseReport(row.report_json);
      return report && !report.hidden ? [{ ...toMessage(row), report, question: row.question, conversationTitle: row.conversation_title }] : [];
    })
    .sort((a, b) => b.report.reportedAt.localeCompare(a.report.reportedAt));
}

export async function removeMessageIndex(messageId: string): Promise<void> {
  await transaction((tx) => unindex(tx, 'message', messageId));
}

export async function referencesCarriedByMessages(limit = 3000): Promise<Reference[]> {
  const rows = await (await db()).all<{ refs_json: string }>(
    `SELECT refs_json FROM messages WHERE role = 'assistant' AND refs_json <> '[]' ORDER BY created_at DESC LIMIT ?`,
    [limit],
  );
  return rows.flatMap((row) => parseReferences(row.refs_json));
}

export async function localOnlyConversations(): Promise<Conversation[]> {
  const rows = await (await db()).all<ConversationRow>(
    'SELECT * FROM conversations WHERE is_local = 1 ORDER BY updated_at DESC',
  );
  return rows.map(toConversation);
}
