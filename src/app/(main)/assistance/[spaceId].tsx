import { AssistanceScreen } from '@/features/assistance';
import { useLocalSearchParams } from 'expo-router';

export default function AssistanceRoute() {
  const { spaceId } = useLocalSearchParams<{ spaceId: string }>();
  return <AssistanceScreen spaceId={spaceId} />;
}
