export type NotificationKind = 'info' | 'success' | 'warning' | 'danger';
export type NotificationCategory = 'general' | 'document' | 'account';

export type AppNotification = {
  id: string;
  kind: NotificationKind;
  category: NotificationCategory;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
};
