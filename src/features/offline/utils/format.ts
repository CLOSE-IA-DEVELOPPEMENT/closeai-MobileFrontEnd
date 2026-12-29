// Tailles en français : o, Ko, Mo, Go.
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 Mo';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  if (bytes < 1024 * 1024 * 1024) {
    const mb = bytes / (1024 * 1024);
    return `${mb < 10 ? mb.toFixed(1).replace('.', ',') : Math.round(mb)} Mo`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1).replace('.', ',').replace(',0', '')} Go`;
}

const pad = (value: number) => String(value).padStart(2, '0');
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

// « aujourd'hui, 14:32 » · « hier, 17:42 » · « 12 déc., 09:10 »
export function formatWhen(iso: string | null, now: Date = new Date()): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const clock = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const diff = startOfDay(now) - startOfDay(date);
  if (diff === 0) return `aujourd’hui, ${clock}`;
  if (diff === 24 * 60 * 60 * 1000) return `hier, ${clock}`;
  return `${date.getDate()} ${MONTHS[date.getMonth()]}, ${clock}`;
}
