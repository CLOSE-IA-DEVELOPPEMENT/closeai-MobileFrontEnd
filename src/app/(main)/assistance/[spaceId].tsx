import { AssistanceScreen } from '@/features/assistance';
import { useLocalSearchParams } from 'expo-router';

export default function AssistanceRoute() {
  const { spaceId, equipmentId } = useLocalSearchParams<{ spaceId: string; equipmentId?: string }>();
  return <AssistanceScreen spaceId={spaceId} equipmentId={equipmentId} />;
}
