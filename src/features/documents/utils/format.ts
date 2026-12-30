import { getLocale, intlTag } from '@/i18n';

export function formatFileSize(bytes: number): string {
  const fr = getLocale() === 'fr';
  if (bytes < 1024) return `${bytes} ${fr ? 'o' : 'B'}`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} ${fr ? 'Ko' : 'KB'}`;
  const mb = (bytes / (1024 * 1024)).toFixed(1);
  return `${fr ? mb.replace('.', ',') : mb} ${fr ? 'Mo' : 'MB'}`;
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(intlTag(), { day: '2-digit', month: 'short', year: 'numeric' });
}
export function formatFileType(mimeType: string): string {
  if (mimeType === 'application/pdf') return 'PDF';
  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') return 'JPEG';
  if (mimeType === 'image/png') return 'PNG';
  return mimeType.split('/').pop()?.toUpperCase() ?? '';
}
