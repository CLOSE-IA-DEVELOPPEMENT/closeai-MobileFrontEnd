import { useAuth } from '@/features/auth';
import { SpacesScreen } from '@/features/spaces';
import { Redirect } from 'expo-router';

export default function Home() {
  const { user } = useAuth();
  if (!user) return <Redirect href="/login" />;

  return <SpacesScreen />;
}
