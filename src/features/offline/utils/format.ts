import { getLocale } from '@/i18n';
import { formatWhen as formatWhenShared } from '@/shared/utils/dates';

// Tailles : o, Ko, Mo, Go en français · KB, MB, GB en anglais.
export function formatBytes(bytes: number): string {
  const fr = getLocale() === 'fr';
  const units = fr ? { kb: 'Ko', mb: 'Mo', gb: 'Go' } : { kb: 'KB', mb: 'MB', gb: 'GB' };
  const decimal = (value: number) => (fr ? value.toFixed(1).replace('.', ',') : value.toFixed(1));
  if (!Number.isFinite(bytes) || bytes <= 0) return `0 ${units.mb}`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} ${units.kb}`;
  if (bytes < 1024 * 1024 * 1024) {
    const mb = bytes / (1024 * 1024);
    return `${mb < 10 ? decimal(mb) : Math.round(mb)} ${units.mb}`;
  }
  const gb = decimal(bytes / (1024 * 1024 * 1024));
  return `${gb.replace(/[.,]0$/, '')} ${units.gb}`;
}

// « aujourd'hui, 14:32 » · « hier, 17:42 » · « 12 déc., 09:10 »
export const formatWhen = formatWhenShared;
