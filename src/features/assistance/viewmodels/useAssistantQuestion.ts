import { useCallback, useEffect, useRef, useState } from 'react';
import { assistanceErrorKind, type AssistanceAnswer, type AssistanceErrorKind } from '../models/assistance.type';
import { askAssistant } from '../services/assistanceService';

export const MAX_QUESTION_LENGTH = 1000;

type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'answered'; answer: AssistanceAnswer }
  | { status: 'error'; kind: AssistanceErrorKind };

// Question posée à l'IA sur l'équipement ou sur l'étape affichée.
export function useAssistantQuestion(equipmentId: string | null, stepId: string | null) {
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [state, setState] = useState<State>({ status: 'idle' });
  const request = useRef(0);

  // Autre équipement ou autre étape : l'ancienne réponse ne correspond plus.
  useEffect(
    () => () => {
      request.current += 1;
      setIsOpen(false);
      setQuestion('');
      setState({ status: 'idle' });
    },
    [equipmentId, stepId],
  );

  const send = useCallback(
    async (text: string) => {
      if (!equipmentId) return;
      const current = ++request.current;
      setState({ status: 'loading' });
      try {
        const answer = await askAssistant(equipmentId, stepId, text.trim());
        if (current === request.current) setState({ status: 'answered', answer });
      } catch (error) {
        if (current === request.current) setState({ status: 'error', kind: assistanceErrorKind(error) });
      }
    },
    [equipmentId, stepId],
  );

  return {
    isOpen,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
    question,
    setQuestion,
    state,
    canSend: question.trim().length > 0 && state.status !== 'loading',
    ask: () => void send(question),
    explain: () => void send(''),
  };
}

export type AssistantQuestion = ReturnType<typeof useAssistantQuestion>;
