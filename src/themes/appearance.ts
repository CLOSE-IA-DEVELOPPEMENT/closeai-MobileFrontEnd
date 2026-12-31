import * as SecureStore from 'expo-secure-store';
import type { AccentKey } from './color';

// Réglages d'apparence choisis dans Paramètres.
export type ThemeMode = 'auto' | 'light' | 'dark' | 'scheduled';
export type TextSize = 'small' | 'normal' | 'large';

export type Appearance = {
  mode: ThemeMode;
  // Thème programmé : sombre de « darkFrom » à « darkTo » (heures locales, « HH:MM »).
  darkFrom: string;
  darkTo: string;
  accent: AccentKey;
  textSize: TextSize;
  highContrast: boolean;
  reduceMotion: boolean;
  // Préférences de notification (rappels dans l'application).
  notifyDocument: boolean;
  notifySync: boolean;
};

// Par défaut, l'application passe en sombre à 19 h et revient en clair à 6 h.
export const DEFAULT_APPEARANCE: Appearance = {
  mode: 'scheduled',
  darkFrom: '19:00',
  darkTo: '06:00',
  accent: 'bordeaux',
  textSize: 'normal',
  highContrast: false,
  reduceMotion: false,
  notifyDocument: true,
  notifySync: false,
};

export const FONT_SCALE: Record<TextSize, number> = { small: 0.9, normal: 1, large: 1.15 };

// ---------- Heures ----------

const TIME_PATTERN = /^([01]?\d|2[0-3]):([0-5]\d)$/;

export function isValidTime(value: unknown): value is string {
  return typeof value === 'string' && TIME_PATTERN.test(value.trim());
}

// « 19:30 » → 1170 (minutes depuis minuit). Valeur invalide : repli sur `fallback`.
export function parseTime(value: string, fallback = 0): number {
  const match = TIME_PATTERN.exec(value.trim());
  if (!match) return fallback;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function formatTime(minutes: number): string {
  const normalized = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

// Vrai si `date` est dans la plage sombre. La plage peut passer minuit (19:00 → 06:00).
export function isDarkAt(date: Date, from: string, to: string): boolean {
  const start = parseTime(from, 19 * 60);
  const end = parseTime(to, 6 * 60);
  const now = minutesOfDay(date);
  if (start === end) return false;
  return start < end ? now >= start && now < end : now >= start || now < end;
}

// Délai avant le prochain changement de thème programmé (en millisecondes).
export function msUntilNextSwitch(date: Date, from: string, to: string): number {
  const start = parseTime(from, 19 * 60);
  const end = parseTime(to, 6 * 60);
  const now = minutesOfDay(date) * 60_000 + date.getSeconds() * 1000 + date.getMilliseconds();
  const targets = [start * 60_000, end * 60_000];
  let best = Infinity;
  for (const target of targets) {
    let delta = target - now;
    if (delta <= 0) delta += 24 * 3_600_000;
    best = Math.min(best, delta);
  }
  return best;
}

// ---------- Sauvegarde ----------

const KEY = 'closeia.appearance';

export function sanitizeAppearance(raw: unknown): Appearance {
  const value = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const pick = <T extends string>(candidate: unknown, allowed: readonly T[], fallback: T): T =>
    allowed.includes(candidate as T) ? (candidate as T) : fallback;
  return {
    mode: pick(value.mode, ['auto', 'light', 'dark', 'scheduled'] as const, DEFAULT_APPEARANCE.mode),
    darkFrom: isValidTime(value.darkFrom) ? formatTime(parseTime(value.darkFrom)) : DEFAULT_APPEARANCE.darkFrom,
    darkTo: isValidTime(value.darkTo) ? formatTime(parseTime(value.darkTo)) : DEFAULT_APPEARANCE.darkTo,
    accent: pick(value.accent, ['bordeaux', 'orange', 'brun', 'vert', 'violet'] as const, DEFAULT_APPEARANCE.accent),
    textSize: pick(value.textSize, ['small', 'normal', 'large'] as const, DEFAULT_APPEARANCE.textSize),
    highContrast: value.highContrast === true,
    reduceMotion: value.reduceMotion === true,
    notifyDocument: typeof value.notifyDocument === 'boolean' ? value.notifyDocument : DEFAULT_APPEARANCE.notifyDocument,
    notifySync: typeof value.notifySync === 'boolean' ? value.notifySync : DEFAULT_APPEARANCE.notifySync,
  };
}

export async function loadAppearance(): Promise<Appearance> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    return sanitizeAppearance(raw ? JSON.parse(raw) : null);
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

export async function saveAppearance(value: Appearance): Promise<void> {
  try {
    await SecureStore.setItemAsync(KEY, JSON.stringify(value));
  } catch {
    // Pas bloquant : le réglage reste actif jusqu'à la fermeture de l'application.
  }
}
