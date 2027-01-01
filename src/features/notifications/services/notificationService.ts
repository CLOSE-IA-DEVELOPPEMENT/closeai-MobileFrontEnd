import { httpClient, isApiConfigured } from '@/shared/api/httpClient';
import axios from 'axios';
import type { AppNotification, NotificationCategory, NotificationKind } from '../models/notification.types';

const KINDS: NotificationKind[] = ['info', 'success', 'warning', 'danger'];
const CATEGORIES: NotificationCategory[] = ['general', 'document', 'account'];

export type NotificationsResult = { items: AppNotification[]; unreadCount: number };
export type NotificationsFailure = 'offline' | 'unknown';

export class NotificationsError extends Error {
  constructor(public readonly kind: NotificationsFailure) {
    super(kind);
  }
}

function parse(raw: unknown): AppNotification | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.id !== 'string' || typeof item.title !== 'string') return null;
  const kind = KINDS.includes(item.kind as NotificationKind) ? (item.kind as NotificationKind) : 'info';
  const category = CATEGORIES.includes(item.category as NotificationCategory) ? (item.category as NotificationCategory) : 'general';
  return {
    id: item.id,
    kind,
    category,
    title: item.title,
    message: typeof item.message === 'string' ? item.message : '',
    createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
    read: item.read === true,
  };
}

export async function fetchNotifications(): Promise<NotificationsResult> {
  if (!isApiConfigured) return { items: [], unreadCount: 0 };
  try {
    const { data } = await httpClient.get<{ data?: unknown[]; unreadCount?: number }>('/notifications', { timeout: 12_000 });
    const items = (Array.isArray(data?.data) ? data.data : []).map(parse).filter((n): n is AppNotification => n !== null);
    const unreadCount = typeof data?.unreadCount === 'number' ? data.unreadCount : items.filter((n) => !n.read).length;
    return { items, unreadCount };
  } catch (error) {
    throw new NotificationsError(axios.isAxiosError(error) && !error.response ? 'offline' : 'unknown');
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  await httpClient.patch(`/notifications/${encodeURIComponent(id)}/read`);
}

export async function markAllNotificationsRead(): Promise<void> {
  await httpClient.patch('/notifications/read-all');
}

export async function clearNotifications(): Promise<void> {
  await httpClient.delete('/notifications');
}
