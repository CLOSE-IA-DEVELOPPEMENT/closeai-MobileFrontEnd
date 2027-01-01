import { getMeta, setMeta } from '@/features/offline/repositories/meta';
import type { ReportedAnswer } from '../models/chat.types';

// Date de la dernière réponse de l'administration vue par cet utilisateur (sert au badge du menu).
const key = (userId: string) => `reports_seen_at:${userId}`;

const latest = (items: ReportedAnswer[]): string =>
  items.reduce((max, { report }) => (report.handledAt && report.handledAt > max ? report.handledAt : max), '');

export async function countNewReplies(userId: string, items: ReportedAnswer[]): Promise<number> {
  const seen = (await getMeta(key(userId))) ?? '';
  return items.filter(({ report }) => report.handledAt !== null && report.handledAt > seen).length;
}

export async function markRepliesSeen(userId: string, items: ReportedAnswer[]): Promise<void> {
  const date = latest(items);
  if (date && date > ((await getMeta(key(userId))) ?? '')) await setMeta(key(userId), date);
}
