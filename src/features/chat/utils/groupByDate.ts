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
const pad = (value: number) => String(value).padStart(2, '0');

// « 09:31 » (heure locale du téléphone), toujours l'heure, quelle que soit la date.
export function formatClock(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function isSameDay(a: string, b: string): boolean {
  const first = new Date(a);
  const second = new Date(b);
  if (Number.isNaN(first.getTime()) || Number.isNaN(second.getTime())) return false;
  return startOfDay(first) === startOfDay(second);
}

const MONTHS_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

// Séparateur de jour : « today » / « yesterday » (à traduire) ou une date « 22 décembre 2026 ».
export function dayLabel(iso: string, now: Date = new Date()): { key: 'today' | 'yesterday' } | { date: string } {
  const date = new Date(iso);
  const today = startOfDay(now);
  const day = startOfDay(date);
  if (day === today) return { key: 'today' };
  if (day === today - DAY) return { key: 'yesterday' };
  return { date: `${date.getDate()} ${MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}` };
}
