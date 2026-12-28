import { DocumentViewerScreen } from '@/features/documents/views/screens/DocumentViewerScreen';
import { useLocalSearchParams } from 'expo-router';

export default function DocumentViewerRoute() {
  const { sourceId, spaceId, name, mimeType } = useLocalSearchParams<{
    sourceId: string;
    spaceId: string;
    name: string;
    mimeType: string;
  }>();

  return (
    <DocumentViewerScreen
      sourceId={sourceId}
      spaceId={spaceId}
      name={name}
      mimeType={mimeType}
    />
  );
}
