import { useAuth } from '@/features/auth';
import { DrawerProvider } from '@/features/menu';
import { Redirect, Stack } from 'expo-router';


export default function MainLayout() {
  const { user, isReady } = useAuth();
  if (!isReady) return null;
  if (!user) return <Redirect href="/login" />;

  return (
    <DrawerProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </DrawerProvider>
  );
}