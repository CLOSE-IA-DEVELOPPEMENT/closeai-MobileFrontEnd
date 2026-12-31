import type { SoonTopic } from '@/shared/navigation/routes';
import { ComingSoonScreen } from '@/shared/ui';
import { useLocalSearchParams } from 'expo-router';

// Écran provisoire des destinations pas encore réalisées (voir shared/navigation/routes.ts).
export default function ComingSoonRoute() {
  const { topic } = useLocalSearchParams<{ topic?: SoonTopic }>();
  return <ComingSoonScreen topic={topic} />;
}
