
type SpeechModule = {
  speak: (
    text: string,
    options?: {
      language?: string;
      onDone?: () => void;
      onStopped?: () => void;
      onError?: (error: Error) => void;
    },
  ) => void;
  stop: () => Promise<void> | void;
};

function load(): SpeechModule | null {
  try {
   
    return require('expo-speech') as SpeechModule;
  } catch {
    return null;
  }
}

// Lance la lecture. Renvoie false si impossible (module absent de cette version de l'application).
// onEnd est appelé quand la lecture finit, est arrêtée ou échoue.
export function speak(text: string, onEnd: () => void, locale = 'fr-FR'): boolean {
  const module = load();
  if (!module) return false;
  try {
    void module.stop();
    module.speak(text, { language: locale, onDone: onEnd, onStopped: onEnd, onError: () => onEnd() });
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking(): void {
  try {
    void load()?.stop();
  } catch {
    // Rien à arrêter.
  }
}