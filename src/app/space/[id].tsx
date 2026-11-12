import { useAuth } from '@/features/auth';
import { SpaceDetailScreen } from '@/features/spaces';
import { Redirect, useLocalSearchParams } from 'expo-router';

export default function SpaceRoute() {
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  if (!user) return <Redirect href="/login" />;

  return <SpaceDetailScreen spaceId={id} />;
}
