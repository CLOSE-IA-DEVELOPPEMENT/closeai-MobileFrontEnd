import { db, transaction } from '../db/database';
import type {
  OutboxCounts,
  PendingAction,
  PendingActionKind,
  PendingQuestion,
  PendingQuestionStatus,
  ReportPayload,
} from '../models/offline.types';
import { newLocalId, nowIso, PENDING_QUESTION_PREFIX } from './ids';

type QuestionRow = {
  id: string;
  conversation_id: string;
  space_id: string | null;
  space_name: string | null;
  question: string;
  language: string | null;
  created_at: string;
  status: string;
  attempts: number;
  last_error: string | null;
};

const toQuestion = (row: QuestionRow): PendingQuestion => ({
  id: row.id,
  conversationId: row.conversation_id,
  spaceId: row.space_id,
  spaceName: row.space_name,
  question: row.question,
  language: row.language,
  createdAt: row.created_at,
  status: (['waiting', 'sending', 'failed'].includes(row.status) ? row.status : 'waiting') as PendingQuestionStatus,
  attempts: row.attempts,
  lastError: row.last_error,
});

// ---------- Questions ----------
export type NewQuestion = {
  conversationId: string;
  spaceId: string | null;
  spaceName: string | null;
  question: string;
  language: string | null;
};

// Enregistre la question sur le téléphone. Un double appui sur « Envoyer » (même texte, même conversation,
// quelques secondes d'écart) ne crée pas une deuxième question.
export async function enqueueQuestion(input: NewQuestion): Promise<PendingQuestion> {
  const executor = await db();
  const recent = await executor.first<QuestionRow>(
    `SELECT * FROM pending_questions
      WHERE conversation_id = ? AND question = ? AND status = 'waiting' AND created_at > ?`,
    [input.conversationId, input.question, new Date(Date.now() - 3000).toISOString()],
  );
  if (recent) return toQuestion(recent);

  const row: QuestionRow = {
    id: newLocalId(PENDING_QUESTION_PREFIX),
    conversation_id: input.conversationId,
    space_id: input.spaceId,
    space_name: input.spaceName,
    question: input.question,
    language: input.language,
    created_at: nowIso(),
    status: 'waiting',
    attempts: 0,
    last_error: null,
  };
  await executor.run(
    `INSERT INTO pending_questions(id, conversation_id, space_id, space_name, question, language, created_at, status, attempts)
     VALUES(?, ?, ?, ?, ?, ?, ?, 'waiting', 0)`,
    [row.id, row.conversation_id, row.space_id, row.space_name, row.question, row.language, row.created_at],
  );
  return toQuestion(row);
}

export async function listQuestions(conversationId?: string): Promise<PendingQuestion[]> {
  const rows = await (await db()).all<QuestionRow>(
    `SELECT * FROM pending_questions${conversationId ? ' WHERE conversation_id = ?' : ''} ORDER BY created_at ASC`,
    conversationId ? [conversationId] : [],
  );
  return rows.map(toQuestion);
}

export async function getQuestion(id: string): Promise<PendingQuestion | null> {
  const row = await (await db()).first<QuestionRow>('SELECT * FROM pending_questions WHERE id = ?', [id]);
  return row ? toQuestion(row) : null;
}

// Réservation atomique : une seule personne (l'écran de chat ou l'envoi automatique) peut envoyer une question.
export async function claimQuestion(id: string): Promise<boolean> {
  const result = await (await db()).run(
    `UPDATE pending_questions SET status = 'sending', attempts = attempts + 1, last_error = NULL
      WHERE id = ? AND status IN ('waiting', 'failed')`,
    [id],
  );
  return result.changes === 1;
}

export async function releaseQuestion(id: string, outcome: { failed?: boolean; error?: string | null } = {}): Promise<void> {
  await (await db()).run(
    `UPDATE pending_questions SET status = ?, last_error = ? WHERE id = ? AND status = 'sending'`,
    [outcome.failed ? 'failed' : 'waiting', outcome.error ?? null, id],
  );
}

export async function deleteQuestion(id: string): Promise<void> {
  await (await db()).run('DELETE FROM pending_questions WHERE id = ?', [id]);
}

export async function deleteQuestionsOf(conversationId: string): Promise<void> {
  await (await db()).run('DELETE FROM pending_questions WHERE conversation_id = ?', [conversationId]);
}

// Modifier le texte d'une question qui n'est pas en cours d'envoi.
export async function updateQuestionText(id: string, question: string): Promise<boolean> {
  const result = await (await db()).run(
    `UPDATE pending_questions SET question = ?, status = 'waiting', last_error = NULL WHERE id = ? AND status <> 'sending'`,
    [question, id],
  );
  return result.changes === 1;
}

export async function updateQuestionScope(conversationId: string, spaceId: string | null, spaceName: string | null): Promise<void> {
  await (await db()).run(
    `UPDATE pending_questions SET space_id = ?, space_name = ? WHERE conversation_id = ? AND status <> 'sending'`,
    [spaceId, spaceName, conversationId],
  );
}

// Au démarrage : une question restée « en cours d'envoi » (application fermée en route) redevient « en attente ».
export async function resetInterrupted(): Promise<void> {
  await (await db()).run(`UPDATE pending_questions SET status = 'waiting' WHERE status = 'sending'`);
}

export async function retryFailedQuestions(): Promise<void> {
  await (await db()).run(`UPDATE pending_questions SET status = 'waiting', last_error = NULL WHERE status = 'failed'`);
}

// ---------- Petites actions ----------
type ActionRow = {
  id: string;
  kind: string;
  target_id: string;
  payload: string | null;
  created_at: string;
  attempts: number;
};

const toAction = (row: ActionRow): PendingAction => {
  let payload: ReportPayload | null = null;
  if (row.payload) {
    try {
      payload = JSON.parse(row.payload) as ReportPayload;
    } catch {
      payload = null;
    }
  }
  return {
    id: row.id,
    kind: row.kind as PendingActionKind,
    targetId: row.target_id,
    payload,
    createdAt: row.created_at,
    attempts: row.attempts,
  };
};

export async function enqueueAction(kind: PendingActionKind, targetId: string, payload?: ReportPayload): Promise<void> {
  await transaction(async (tx) => {
    if (kind === 'save' || kind === 'unsave') {
      // Enregistrer puis retirer hors ligne = rien à envoyer.
      await tx.run(`DELETE FROM pending_actions WHERE target_id = ? AND kind IN ('save', 'unsave')`, [targetId]);
    } else {
      await tx.run('DELETE FROM pending_actions WHERE target_id = ? AND kind = ?', [targetId, kind]);
    }
    await tx.run(
      'INSERT INTO pending_actions(id, kind, target_id, payload, created_at, attempts) VALUES(?, ?, ?, ?, ?, 0)',
      [newLocalId('a'), kind, targetId, payload ? JSON.stringify(payload) : null, nowIso()],
    );
  });
}

export async function listActions(): Promise<PendingAction[]> {
  const rows = await (await db()).all<ActionRow>('SELECT * FROM pending_actions ORDER BY created_at ASC');
  return rows.map(toAction);
}

export async function deleteAction(id: string): Promise<void> {
  await (await db()).run('DELETE FROM pending_actions WHERE id = ?', [id]);
}

export async function bumpAction(id: string, error: string): Promise<number> {
  const executor = await db();
  await executor.run('UPDATE pending_actions SET attempts = attempts + 1, last_error = ? WHERE id = ?', [error, id]);
  return (await executor.first<{ attempts: number }>('SELECT attempts FROM pending_actions WHERE id = ?', [id]))?.attempts ?? 0;
}

export async function countOutbox(): Promise<OutboxCounts> {
  const executor = await db();
  const q = await executor.first<{ total: number; sending: number; failed: number }>(
    `SELECT COUNT(*) AS total,
            SUM(CASE WHEN status = 'sending' THEN 1 ELSE 0 END) AS sending,
            SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed
       FROM pending_questions`,
  );
  const a = await executor.first<{ n: number }>('SELECT COUNT(*) AS n FROM pending_actions');
  return {
    questions: q?.total ?? 0,
    sending: q?.sending ?? 0,
    failed: q?.failed ?? 0,
    actions: a?.n ?? 0,
  };
}
