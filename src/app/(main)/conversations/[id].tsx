import { ChatScreen } from '@/features/chat';
import { useLocalSearchParams } from 'expo-router';

export default function ConversationRoute() {
  const { id, spaceId, q } = useLocalSearchParams<{ id: string; spaceId?: string; q?: string }>();
  return <ChatScreen conversationId={id} initialSpaceId={spaceId ?? null} initialQuestion={typeof q === 'string' && q.trim() ? q : null} />;
}
