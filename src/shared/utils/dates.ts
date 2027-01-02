import { getStrings, intlTag } from '@/i18n';

const pad = (value: number) => String(value).padStart(2, '0');
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
const DAY = 24 * 60 * 60 * 1000;

export const capitalize = (text: string) => (text ? text[0].toUpperCase() + text.slice(1) : text);

// « aujourd’hui, 14:32 » · « hier, 17:42 » · « 12 déc., 09:10 » (selon la langue choisie).
export function formatWhen(iso: string | null, now: Date = new Date()): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const t = getStrings();
  const clock = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const diff = startOfDay(now) - startOfDay(date);
  if (diff === 0) return t.dates.at(t.dates.today.toLowerCase(), clock);
  if (diff === DAY) return t.dates.at(t.dates.yesterday.toLowerCase(), clock);
  let day: string;
  try {
    day = date.toLocaleDateString(intlTag(), { day: 'numeric', month: 'short' });
  } catch {
    day = `${date.getDate()}/${date.getMonth() + 1}`;
  }
  return t.dates.at(day, clock);
}

// Forme courte pour les listes déjà regroupées par jour : « 08:23 » aujourd'hui et hier, sinon « 12 mars ».
export function formatShort(iso: string | null, now: Date = new Date()): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diff = startOfDay(now) - startOfDay(date);
  if (diff >= 0 && diff <= DAY) return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  try {
    return date.toLocaleDateString(intlTag(), { day: 'numeric', month: 'short' });
  } catch {
    return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
  }
}
