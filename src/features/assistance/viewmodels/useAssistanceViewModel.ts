import { routes } from '@/shared/navigation/routes';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  assistanceErrorKind,
  type AssistanceErrorKind,
  type Equipment,
  type ProofDocument,
} from '../models/assistance.type';
import { getEquipment, listEquipments } from '../services/assistanceService';
import { parseEquipmentCode } from '../utils/equipmentCode';

export type ScanNotice = AssistanceErrorKind | 'unknown_code' | 'other_space';

type State =
  | { status: 'searching'; notice: ScanNotice | null }
  | { status: 'loading' }
  | { status: 'ready'; equipment: Equipment };

// Reconnaissance de l'équipement, puis parcours de ses étapes.
export function useAssistanceViewModel(spaceId: string, initialEquipmentId?: string) {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: 'searching', notice: null });
  const [stepIndex, setStepIndex] = useState(0);
  const [equipments, setEquipments] = useState<Equipment[]>([]);
  // Le même code est lu plusieurs fois par seconde : on ne le traite qu'une fois.
  const lastCode = useRef<string | null>(null);
  const request = useRef(0);

  // Choix manuel si le QR code est abîmé. Sans réponse, le scan reste possible.
  useEffect(() => {
    let cancelled = false;
    listEquipments(spaceId)
      .then((items) => {
        if (!cancelled) setEquipments(items);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      request.current += 1;
    };
  }, [spaceId]);

  const open = useCallback(
    async (equipmentId: string) => {
      const current = ++request.current;
      setState({ status: 'loading' });
      setStepIndex(0);
      try {
        const equipment = await getEquipment(equipmentId);
        if (current !== request.current) return;
        setState(
          equipment.spaceId === spaceId
            ? { status: 'ready', equipment }
            : { status: 'searching', notice: 'other_space' },
        );
      } catch (error) {
        if (current === request.current) {
          setState({ status: 'searching', notice: assistanceErrorKind(error) });
        }
      }
    },
    [spaceId],
  );

  useEffect(() => {
    if (initialEquipmentId) void open(initialEquipmentId);
  }, [initialEquipmentId, open]);

  const onCode = useCallback(
    (data: string) => {
      if (data === lastCode.current) return;
      lastCode.current = data;
      const equipmentId = parseEquipmentCode(data);
      if (equipmentId) void open(equipmentId);
      else setState((previous) => (previous.status === 'searching' ? { status: 'searching', notice: 'unknown_code' } : previous));
    },
    [open],
  );

  const scanAgain = useCallback(() => {
    lastCode.current = null;
    request.current += 1;
    setState({ status: 'searching', notice: null });
  }, []);

  const equipment = state.status === 'ready' ? state.equipment : null;
  const stepCount = equipment?.steps.length ?? 0;

  const openProof = useCallback(
    (proof: ProofDocument, citation?: { marker: number; excerpt: string }) => {
      router.push(
        routes.document({
          documentId: proof.id,
          spaceId,
          name: proof.title,
          kind: proof.mimeType.startsWith('image/') ? 'image' : 'pdf',
          page: proof.page,
          version: proof.version,
          ...citation,
        }),
      );
    },
    [router, spaceId],
  );

  const goBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace(routes.home);
  }, [router]);

  return {
    state,
    equipment,
    equipments,
    step: equipment?.steps[stepIndex] ?? null,
    stepIndex,
    stepCount,
    previousStep: () => setStepIndex((index) => Math.max(index - 1, 0)),
    nextStep: () => setStepIndex((index) => Math.min(index + 1, stepCount - 1)),
    onCode,
    open,
    scanAgain,
    openProof,
    openHistory: () => router.push(routes.assistanceHistory),
    goBack,
  };
}
