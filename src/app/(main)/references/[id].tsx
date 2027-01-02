import { ReferenceDetailScreen } from '@/features/references';
import { useLocalSearchParams } from 'expo-router';

export default function ReferenceRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ReferenceDetailScreen referenceId={id} />;
}