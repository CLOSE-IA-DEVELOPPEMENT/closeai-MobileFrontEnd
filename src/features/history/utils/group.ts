import type { HistoryFilter, HistoryItem } from '../models/history.types';

export type GroupKey = 'today' | 'yesterday' | 'week' | 'earlier';
export type HistorySection = { key: GroupKey; items: HistoryItem[] };

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
const DAY = 24 * 60 * 60 * 1000;

export function groupKeyFor(iso: string, now: Date): GroupKey {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return 'earlier';
  const today = startOfDay(now);
  if (time >= today) return 'today';
  if (time >= today - DAY) return 'yesterday';
  if (time >= today - 6 * DAY) return 'week';
  return 'earlier';
}

export function matchesFilter(item: HistoryItem, filter: HistoryFilter): boolean {
  if (filter === 'all') return true;
  // « Scans AR » regroupe aussi les codes QR.
  if (filter === 'scan') return item.kind === 'scan' || item.kind === 'qr';
  return item.kind === filter;
}

export function groupHistory(items: HistoryItem[], filter: HistoryFilter, now = new Date()): HistorySection[] {
  const order: GroupKey[] = ['today', 'yesterday', 'week', 'earlier'];
  const buckets = new Map<GroupKey, HistoryItem[]>();
  const sorted = items
    .filter((item) => matchesFilter(item, filter))
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  for (const item of sorted) {
    const key = groupKeyFor(item.at, now);
    buckets.set(key, [...(buckets.get(key) ?? []), item]);
  }
  return order.filter((key) => buckets.has(key)).map((key) => ({ key, items: buckets.get(key) ?? [] }));
}
