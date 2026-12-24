import type { Conversation, Message } from '../models/chat.types';

// Données simulées : utilisées seulement si EXPO_PUBLIC_API_URL n'est pas renseignée (développement).
export const mockConversations: Conversation[] = [
  {
    id: 'c_01',
    title: 'Règlement : retards et absences',
    spaceId: 'sp_12',
    spaceName: 'Règlement intérieur',
    createdAt: '2026-12-23T09:30:00Z',
    updatedAt: '2026-12-23T09:31:10Z',
    lastMessagePreview: 'Un retard de plus de 15 minutes…',
  },
  {
    id: 'c_02',
    title: 'Nouvelle conversation',
    spaceId: null,
    spaceName: null,
    createdAt: '2026-12-22T14:00:00Z',
    updatedAt: '2026-12-22T14:00:00Z',
    lastMessagePreview: null,
  },
];

export const mockMessages: Message[] = [];
