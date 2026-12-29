import { mapVoiceError, type VoiceFailure } from '../utils/voice';

// Dictée vocale (voix → texte) avec expo-speech-recognition.
// Module natif : absent d'un APK construit avant son ajout. Chargement différé et protégé.

type Subscription = { remove: () => void };
type RecognitionResult = { transcript: string };
type NativeModule = {
  start: (options: {
    lang: string;
    interimResults: boolean;
    continuous: boolean;
    addsPunctuation?: boolean;
    requiresOnDeviceRecognition?: boolean;
  }) => void;
  stop: () => void;
  abort: () => void;
  requestPermissionsAsync: () => Promise<{ granted: boolean }>;
  supportsOnDeviceRecognition?: () => boolean;
  addListener: (event: string, listener: (event: never) => void) => Subscription;
};

function load(): NativeModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('expo-speech-recognition') as { ExpoSpeechRecognitionModule: NativeModule })
      .ExpoSpeechRecognitionModule;
  } catch {
    return null;
  }
}

export type DictationHandlers = {
  onText: (transcript: string) => void; // texte reconnu jusqu'ici (provisoire puis final)
  onEnd: () => void; // dictée terminée (arrêt, silence ou erreur)
  onError: (failure: VoiceFailure) => void;
};

export type Dictation = { stop: () => void; abort: () => void };

// Lance la dictée. Renvoie null si impossible (l'erreur est signalée par onError).
export async function startDictation(
  handlers: DictationHandlers,
  options: { offline: boolean; locale?: string },
): Promise<Dictation | null> {
  const module = load();
  if (!module) {
    handlers.onError('unavailable');
    return null;
  }

  try {
    const permission = await module.requestPermissionsAsync();
    if (!permission.granted) {
      handlers.onError('permission');
      return null;
    }

    const subscriptions: Subscription[] = [];
    const cleanup = () => {
      subscriptions.forEach((subscription) => subscription.remove());
      subscriptions.length = 0;
    };

    subscriptions.push(
      module.addListener('result', ((event: { results: RecognitionResult[] }) => {
        const transcript = event.results?.[0]?.transcript;
        if (typeof transcript === 'string') handlers.onText(transcript);
      }) as never),
      module.addListener('error', ((event: { error: string }) => {
        const failure = mapVoiceError(event.error);
        if (failure) handlers.onError(failure);
      }) as never),
      module.addListener('end', (() => {
        cleanup();
        handlers.onEnd();
      }) as never),
    );

    module.start({
      lang: options.locale ?? 'fr-FR',
      interimResults: true,
      continuous: false,
      addsPunctuation: true,
      // Hors ligne : reconnaissance sur l'appareil si elle est disponible.
      requiresOnDeviceRecognition: options.offline && (module.supportsOnDeviceRecognition?.() ?? false),
    });

    return {
      stop: () => module.stop(),
      abort: () => {
        cleanup();
        module.abort();
      },
    };
  } catch {
    handlers.onError('unknown');
    return null;
  }
}