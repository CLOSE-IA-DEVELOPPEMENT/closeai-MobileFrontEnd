import { useStrings } from '@/i18n';
import { routes, type DocumentTarget } from '@/shared/navigation/routes';
import { useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { isDocumentFileError, type DocumentFileErrorKind } from '../models/documentFile.types';
import { getDocumentFile } from '../services/documentFileService';

type State =
  | { status: 'loading'; percent: number | null }
  | { status: 'ready'; uri: string }
  | { status: 'error'; kind: DocumentFileErrorKind };

export type PageInfo = { current: number; total: number };


export function useDocumentViewerViewModel(target: DocumentTarget) {
  const t = useStrings();
  const router = useRouter();
  const [state, setState] = useState<State>({ status: 'loading', percent: 0 });
  const [attempt, setAttempt] = useState(0);
  const [pageInfo, setPageInfo] = useState<PageInfo | null>(null);
  const uriRef = useRef<string | null>(null);

  const { documentId, spaceId, name, kind, version } = target;

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading', percent: 0 });
    setPageInfo(null);

    getDocumentFile(
      { documentId, spaceId, name, kind, version },
      {
        signal: controller.signal,
        // On ne met l'affichage à jour que quand le pourcentage entier change.
        onProgress: (ratio) => {
          const percent = ratio === null ? null : Math.round(ratio * 100);
          setState((previous) =>
            previous.status === 'loading' && previous.percent !== percent
              ? { status: 'loading', percent }
              : previous,
          );
        },
      },
    )
      .then(({ uri }) => {
        if (controller.signal.aborted) return;
        uriRef.current = uri;
        setState({ status: 'ready', uri });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({ status: 'error', kind: isDocumentFileError(error) ? error.kind : 'unknown' });
      });

    return () => controller.abort();
  }, [documentId, spaceId, name, kind, version, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  const goBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace(routes.home);
  }, [router]);

  // Le fichier est lisible mais le visualiseur n'a pas pu l'afficher (fichier abîmé, mémoire).
  const onRenderError = useCallback(() => setState({ status: 'error', kind: 'unknown' }), []);

  const onPdfLoaded = useCallback((total: number) => {
    setPageInfo((previous) => ({ current: previous?.current ?? 1, total }));
  }, []);

  const onPageChanged = useCallback((current: number, total: number) => {
    setPageInfo({ current, total });
  }, []);

  const openElsewhere = useCallback(async () => {
    const uri = uriRef.current;
    if (!uri) return;
    try {
      if (!(await Sharing.isAvailableAsync())) throw new Error('SHARING_UNAVAILABLE');
      await Sharing.shareAsync(uri, {
        mimeType: kind === 'pdf' ? 'application/pdf' : 'image/*',
        dialogTitle: t.viewer.openElsewhere,
      });
    } catch {
      Alert.alert(t.viewer.openElsewhere, t.viewer.openElsewhereFailed);
    }
  }, [kind]);

  return { state, pageInfo, retry, goBack, onRenderError, onPdfLoaded, onPageChanged, openElsewhere };
}