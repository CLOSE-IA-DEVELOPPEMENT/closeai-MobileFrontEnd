import { DocumentViewerScreen, parseDocumentTarget } from '@/features/documents';
import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

export default function DocumentRoute() {
  const params = useLocalSearchParams();
  const target = useMemo(
    () => parseDocumentTarget(params),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [params.id, params.spaceId, params.name, params.kind, params.page, params.version],
  );
  return <DocumentViewerScreen target={target} />;
}