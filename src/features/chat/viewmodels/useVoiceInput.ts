import { useCallback, useEffect, useRef, useState } from 'react';
import { startDictation, type Dictation } from '../services/voiceInputService';
import { mergeTranscript, type VoiceFailure } from '../utils/voice';

type Options = {
  // Reçoit le texte complet à mettre dans la zone de saisie (texte tapé + texte dicté).
  onChangeText: (text: string) => void;
  onError: (failure: VoiceFailure) => void;
  offline: boolean;
  // Langue de la dictée (ex. « en-US »).
  locale?: string;
};

export function useVoiceInput({ onChangeText, onError, offline, locale }: Options) {
  const [isListening, setIsListening] = useState(false);
  const session = useRef<Dictation | null>(null);
  const active = useRef(false);

  const stop = useCallback(() => {
    session.current?.stop();
  }, []);

  // Quitter l'écran coupe le micro.
  useEffect(
    () => () => {
      active.current = false;
      session.current?.abort();
    },
    [],
  );

  const toggle = useCallback(
    async (currentText: string) => {
      if (active.current) {
        stop();
        return;
      }
      active.current = true;
      setIsListening(true);
      const finish = () => {
        active.current = false;
        session.current = null;
        setIsListening(false);
      };
      const dictation = await startDictation(
        {
          onText: (transcript) => onChangeText(mergeTranscript(currentText, transcript)),
          onEnd: finish,
          onError: (failure) => {
            finish();
            onError(failure);
          },
        },
        { offline, locale },
      );
      if (dictation) session.current = dictation;
      else finish();
    },
    [offline, locale, onChangeText, onError, stop],
  );

  return { isListening, toggle, stop };
}