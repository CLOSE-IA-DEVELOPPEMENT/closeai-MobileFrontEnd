import { useCallback, useEffect, useRef, useState } from 'react';
import { assistanceErrorKind, type AssistanceErrorKind, type Intervention } from '../models/assistance.type';
import { addPhoto, completeIntervention, confirmStep, startIntervention } from '../services/assistanceService';

export type InterventionAction = 'start' | 'confirm' | 'photo' | 'finish';

// Intervention sur l'équipement affiché. Chaque action est enregistrée tout de suite sur le serveur.
export function useIntervention(equipmentId: string | null) {
  const [intervention, setIntervention] = useState<Intervention | null>(null);
  const [busy, setBusy] = useState<InterventionAction | null>(null);
  const [error, setError] = useState<AssistanceErrorKind | null>(null);
  const session = useRef(0);
  const inFlight = useRef(false);

  useEffect(
    () => () => {
      session.current += 1;
      inFlight.current = false;
      setIntervention(null);
      setBusy(null);
      setError(null);
    },
    [equipmentId],
  );

  // Renvoie vrai si l'action a réussi. Une seule action à la fois (double appui).
  const run = useCallback(async (action: InterventionAction, call: () => Promise<Intervention>): Promise<boolean> => {
    if (inFlight.current) return false;
    const current = session.current;
    inFlight.current = true;
    setBusy(action);
    setError(null);
    try {
      const next = await call();
      if (current !== session.current) return false;
      setIntervention(next);
      return true;
    } catch (caught) {
      if (current === session.current) {
        const kind = assistanceErrorKind(caught);
        setError(action === 'photo' && kind === 'unknown' ? 'photo' : kind);
      }
      return false;
    } finally {
      if (current === session.current) {
        inFlight.current = false;
        setBusy(null);
      }
    }
  }, []);

  const id = intervention?.id ?? null;

  return {
    intervention,
    busy,
    error,
    isOpen: intervention !== null && intervention.completedAt === null,
    isDone: intervention !== null && intervention.completedAt !== null,
    isConfirmed: (stepId: string | undefined) =>
      intervention?.confirmedSteps.some((step) => step.stepId === stepId) ?? false,
    start: async () => (equipmentId ? run('start', () => startIntervention(equipmentId)) : false),
    confirm: async (stepId: string) => (id ? run('confirm', () => confirmStep(id, stepId)) : false),
    sendPhoto: async (uri: string, stepId: string | null) => (id ? run('photo', () => addPhoto(id, uri, stepId)) : false),
    finish: async (note: string) => (id ? run('finish', () => completeIntervention(id, note.trim())) : false),
  };
}
