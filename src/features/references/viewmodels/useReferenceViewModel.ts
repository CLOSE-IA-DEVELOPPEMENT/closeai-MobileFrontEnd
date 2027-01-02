import { routes } from '@/shared/navigation/routes';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  isReferencesError,
  type Reference,
  type ReferencesErrorKind,
} from '../models/reference.type';
import { getReference } from '../services/referenceService';

type State =
  | { status: 'loading' }
  | { status: 'ready'; reference: Reference }
  | { status: 'error'; kind: ReferencesErrorKind };

// Détail d'une source : chargement, erreurs (réseau, droit retiré, document supprimé) et ouverture du document.
export function useReferenceViewModel(referenceId: string) {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });
    getReference(referenceId)
      .then((reference) => {
        if (!cancelled) setState({ status: 'ready', reference });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setState({ status: 'error', kind: isReferencesError(error) ? error.kind : 'unknown' });
      });
    return () => {
      cancelled = true;
    };
  }, [referenceId, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  const goBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace(routes.home);
  }, [router]);

  const openDocument = useCallback(() => {
    if (state.status !== 'ready') return;
    const { reference } = state;
    router.push(
      routes.document({
        documentId: reference.documentId,
        spaceId: reference.spaceId,
        name: reference.documentName,
        kind: reference.kind,
        page: reference.page,
                version: reference.version || null,
      }),
    );
  }, [router, state]);

  return { state, retry, goBack, openDocument };
}