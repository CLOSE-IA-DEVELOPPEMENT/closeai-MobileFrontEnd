import type { Conversation } from '../models/chat.types';

export type SectionKey = 'today' | 'yesterday' | 'week' | 'older';
export type ConversationSection = { key: SectionKey; data: Conversation[] };

const DAY = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function sectionFor(updatedAt: string, now: Date): SectionKey {
  const time = new Date(updatedAt).getTime();
  if (Number.isNaN(time)) return 'older';
  const today = startOfDay(now);
  if (time >= today) return 'today';
  if (time >= today - DAY) return 'yesterday';
  if (time >= today - 6 * DAY) return 'week';
  return 'older';
}

// Regroupe (liste déjà triée par activité récente) : Aujourd'hui, Hier, Cette semaine, Plus ancien.
export function groupConversations(items: Conversation[], now: Date = new Date()): ConversationSection[] {
  const order: SectionKey[] = ['today', 'yesterday', 'week', 'older'];
  const buckets = new Map<SectionKey, Conversation[]>(order.map((key) => [key, []]));
  for (const item of items) buckets.get(sectionFor(item.updatedAt, now))!.push(item);
  return order.filter((key) => buckets.get(key)!.length > 0).map((key) => ({ key, data: buckets.get(key)! }));
}

// « 09:31 » aujourd'hui, sinon « 22 déc. ».
export function formatTime(updatedAt: string, now: Date = new Date()): string {
  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) return '';
  if (startOfDay(date) === startOfDay(now)) {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
  const months = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  return `${date.getDate()} ${months[date.getMonth()]}`;
}
