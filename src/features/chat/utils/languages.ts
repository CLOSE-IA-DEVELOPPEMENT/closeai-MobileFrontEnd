// Langues proposées par le sélecteur du chat (langue des réponses ET de la voix).
// « auto » : la réponse suit la langue de la question.
export type ConcreteLanguage = 'fr' | 'en' | 'es' | 'pt' | 'de' | 'it' | 'ar';
export type LanguageCode = 'auto' | ConcreteLanguage;

export type LanguageOption = {
  code: LanguageCode;
  // Nom dans sa propre langue (« auto » : le texte vient de fr.chat.language.auto).
  label: string;
  // Sigle du bouton du chat.
  short: string;
  // Langue de la dictée et de la lecture à voix haute.
  voiceLocale: string;
};

export const DEFAULT_VOICE_LOCALE = 'fr-FR';

export const LANGUAGES: readonly LanguageOption[] = [
  { code: 'auto', label: 'Automatique', short: 'AUTO', voiceLocale: DEFAULT_VOICE_LOCALE },
  { code: 'fr', label: 'Français', short: 'FR', voiceLocale: 'fr-FR' },
  { code: 'en', label: 'English', short: 'EN', voiceLocale: 'en-US' },
  { code: 'es', label: 'Español', short: 'ES', voiceLocale: 'es-ES' },
  { code: 'pt', label: 'Português', short: 'PT', voiceLocale: 'pt-PT' },
  { code: 'de', label: 'Deutsch', short: 'DE', voiceLocale: 'de-DE' },
  { code: 'it', label: 'Italiano', short: 'IT', voiceLocale: 'it-IT' },
  { code: 'ar', label: 'العربية', short: 'AR', voiceLocale: 'ar-SA' },
];

export function isLanguageCode(value: unknown): value is LanguageCode {
  return typeof value === 'string' && LANGUAGES.some((language) => language.code === value);
}

export function optionFor(code: LanguageCode): LanguageOption {
  return LANGUAGES.find((language) => language.code === code) ?? LANGUAGES[0];
}

// Mots très courants : suffisent à reconnaître la langue d'une réponse de plusieurs phrases.
const STOPWORDS: Record<Exclude<ConcreteLanguage, 'ar'>, string[]> = {
  fr: ['le', 'la', 'les', 'des', 'du', 'un', 'une', 'et', 'est', 'que', 'qui', 'dans', 'pour', 'pas', 'sur', 'avec', 'ce', 'cette', 'sont', 'au', 'aux', 'ne', 'vous', 'nous'],
  en: ['the', 'and', 'is', 'are', 'of', 'to', 'in', 'that', 'for', 'with', 'this', 'it', 'on', 'as', 'be', 'was', 'not', 'you', 'your', 'can'],
  es: ['el', 'los', 'las', 'una', 'es', 'por', 'con', 'para', 'del', 'está', 'muy', 'pero', 'como', 'más', 'su', 'sus', 'se', 'si', 'cuando'],
  pt: ['os', 'uma', 'não', 'são', 'você', 'está', 'também', 'do', 'da', 'dos', 'das', 'em', 'com', 'para', 'muito', 'mas', 'ou', 'ao', 'pelo'],
  de: ['der', 'die', 'das', 'und', 'ist', 'nicht', 'ein', 'eine', 'mit', 'für', 'auf', 'den', 'dem', 'zu', 'von', 'sie', 'wir', 'auch', 'oder'],
  it: ['il', 'lo', 'gli', 'è', 'che', 'di', 'un', 'una', 'per', 'con', 'non', 'sono', 'del', 'della', 'nel', 'nella', 'anche', 'come', 'più'],
};

// Devine la langue d'un texte (pour lire une réponse « automatique » avec la bonne voix).
// Renvoie null si le texte est trop court ou ambigu.
export function detectLanguage(text: string): ConcreteLanguage | null {
  const letters = text.match(/\p{L}/gu) ?? [];
  if (letters.length < 12) return null;
  const arabic = letters.filter((letter) => /[\u0600-\u06FF]/.test(letter)).length;
  if (arabic / letters.length > 0.4) return 'ar';

  const words = text.toLowerCase().match(/\p{L}+/gu) ?? [];
  let best: ConcreteLanguage | null = null;
  let bestScore = 0;
  let second = 0;
  for (const code of Object.keys(STOPWORDS) as Array<keyof typeof STOPWORDS>) {
    const list = new Set(STOPWORDS[code]);
    const score = words.reduce((sum, word) => sum + (list.has(word) ? 1 : 0), 0);
    if (score > bestScore) {
      second = bestScore;
      bestScore = score;
      best = code;
    } else if (score > second) {
      second = score;
    }
  }
  return bestScore >= 2 && bestScore > second ? best : null;
}

// Voix à utiliser : la langue choisie, sinon (automatique) celle du texte, sinon le français.
export function voiceLocaleFor(code: LanguageCode, text?: string): string {
  if (code !== 'auto') return optionFor(code).voiceLocale;
  const detected = text ? detectLanguage(text) : null;
  return detected ? optionFor(detected).voiceLocale : DEFAULT_VOICE_LOCALE;
}
