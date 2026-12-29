export type VoiceFailure = 'permission' | 'no_speech' | 'network' | 'unavailable' | 'unknown';

// Codes d'erreur de expo-speech-recognition → cause affichée à l'utilisateur.
export function mapVoiceError(code: string): VoiceFailure | null {
  switch (code) {
    case 'aborted':
      return null; // arrêt volontaire : pas d'erreur à montrer
    case 'not-allowed':
      return 'permission';
    case 'no-speech':
    case 'speech-timeout':
    case 'nomatch':
      return 'no_speech';
    case 'network':
      return 'network';
    case 'service-not-allowed':
    case 'language-not-supported':
    case 'busy':
    case 'audio-capture':
      return 'unavailable';
    default:
      return 'unknown';
  }
}

// Texte déjà tapé + texte dicté (avec une espace entre les deux si besoin).
export function mergeTranscript(base: string, transcript: string): string {
  const spoken = transcript.trim();
  if (!spoken) return base;
  if (!base.trim()) return spoken;
  return `${base.replace(/\s+$/, '')} ${spoken}`;
}