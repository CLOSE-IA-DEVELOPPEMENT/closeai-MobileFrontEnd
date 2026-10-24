import { useAuth } from '@/features/auth';
import { Redirect } from 'expo-router';

export default function Index() {
  const { user } = useAuth();
  return <Redirect href={user ? '/home' : '/login'} />;
}