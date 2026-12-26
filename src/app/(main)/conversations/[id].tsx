import { ChatScreen } from '@/features/chat';
import { useLocalSearchParams } from 'expo-router';

export default function ConversationRoute() {
  const { id, spaceId } = useLocalSearchParams<{ id: string; spaceId?: string }>();
  return <ChatScreen conversationId={id} initialSpaceId={spaceId ?? null} />;
}
