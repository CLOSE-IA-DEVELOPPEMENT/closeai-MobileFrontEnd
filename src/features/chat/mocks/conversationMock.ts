import type { Reference } from '@/features/references';
import type { Conversation, Message } from '../models/chat.types';

// Données simulées : utilisées seulement si EXPO_PUBLIC_API_URL n'est pas renseignée (développement).
// Le magasin vit en mémoire : il est perdu quand l'application redémarre.

// Mêmes espaces que features/spaces/mocks/spaceMock.ts.
const SPACE_NAMES: Record<string, string> = {
  'space-1': 'Règlement intérieur',
  'space-2': 'Mathématiques 4ème année',
  'space-3': 'Procédures d’atelier',
  'space-4': 'English for engineers',
};

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

const REFERENCES: Reference[] = [
  {
    id: 'r_demo_1',
    marker: 1,
    documentId: 'src_demo_reglement',
    spaceId: 'space-1',
    documentName: 'Reglement_interieur_2026.pdf',
    version: '2',
    kind: 'pdf',
    page: 3,
    excerpt: 'Toute absence doit être signalée à l’établissement dans un délai de 24 heures.',
  },
  {
    id: 'r_demo_2',
    marker: 2,
    documentId: 'src_demo_charte',
    spaceId: 'space-1',
    documentName: 'Charte_vie_scolaire.pdf',
    version: '1',
    kind: 'pdf',
    page: 4,
    excerpt: 'Une absence de plus de 3 jours doit être justifiée par un document officiel.',
  },
];

const conversations: Conversation[] = [
  {
    id: 'c_01',
    title: 'Règles d’absence',
    spaceId: 'space-1',
    spaceName: SPACE_NAMES['space-1'],
    createdAt: ago(40 * MINUTE),
    updatedAt: ago(38 * MINUTE),
    lastMessagePreview: 'Une absence doit être signalée dans les 24 heures…',
  },
  {
    id: 'c_02',
    title: 'Retards et sanctions',
    spaceId: 'space-1',
    spaceName: SPACE_NAMES['space-1'],
    createdAt: ago(DAY + 3 * 60 * MINUTE),
    updatedAt: ago(DAY + 2 * 60 * MINUTE),
    lastMessagePreview: 'Un retard de plus de 15 minutes entraîne…',
  },
  {
    id: 'c_03',
    title: 'Dérivées : rappel',
    spaceId: 'space-2',
    spaceName: SPACE_NAMES['space-2'],
    createdAt: ago(3 * DAY),
    updatedAt: ago(3 * DAY),
    lastMessagePreview: 'La dérivée d’un produit se calcule avec…',
  },
  {
    id: 'c_04',
    title: 'Nouvelle conversation',
    spaceId: null,
    spaceName: null,
    createdAt: ago(9 * DAY),
    updatedAt: ago(9 * DAY),
    lastMessagePreview: null,
  },
];

const messages = new Map<string, Message[]>([
  [
    'c_01',
    [
      {
        id: 'm_01',
        conversationId: 'c_01',
        role: 'user',
        content: 'Que dois-je faire en cas d’absence ?',
        status: 'done',
        references: [],
        createdAt: ago(40 * MINUTE),
      },
      {
        id: 'm_02',
        conversationId: 'c_01',
        role: 'assistant',
        content:
          'En cas d’absence, l’élève doit prévenir l’établissement dans les **24 heures** [1]. Une absence de plus de 3 jours doit être justifiée par un document officiel [1] [2].',
        status: 'done',
        references: REFERENCES,
        createdAt: ago(38 * MINUTE),
      },
    ],
  ],
]);

export const mockConversations = conversations;

export function sortedConversations(): Conversation[] {
  return [...conversations].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function addConversation(spaceId: string | null): Conversation {
  const now = new Date().toISOString();
  const created: Conversation = {
    id: `c_${Date.now()}`,
    title: 'Nouvelle conversation',
    spaceId,
    spaceName: spaceId ? (SPACE_NAMES[spaceId] ?? null) : null,
    createdAt: now,
    updatedAt: now,
    lastMessagePreview: null,
  };
  conversations.push(created);
  return created;
}

export function patchConversation(
  id: string,
  patch: { spaceId?: string | null; title?: string },
): Conversation | null {
  const index = conversations.findIndex((item) => item.id === id);
  if (index < 0) return null;
  const current = conversations[index];
  const spaceId = patch.spaceId === undefined ? current.spaceId : patch.spaceId;
  conversations[index] = {
    ...current,
    title: patch.title ?? current.title,
    spaceId,
    spaceName: spaceId ? (SPACE_NAMES[spaceId] ?? current.spaceName) : null,
  };
  return conversations[index];
}

export function removeConversation(id: string): void {
  const index = conversations.findIndex((item) => item.id === id);
  if (index >= 0) conversations.splice(index, 1);
  messages.delete(id);
}

const savedIds = new Set<string>(['m_02']);

export function messagesOf(conversationId: string): Message[] {
  return (messages.get(conversationId) ?? []).map((message) => ({ ...message, saved: savedIds.has(message.id) }));
}

export function setSaved(messageId: string, saved: boolean): void {
  if (saved) savedIds.add(messageId);
  else savedIds.delete(messageId);
}

export function savedMessages(): Message[] {
  const all = [...messages.values()].flat().filter((message) => savedIds.has(message.id));
  return all
    .map((message) => ({ ...message, saved: true }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function storeExchange(conversationId: string, exchange: Message[]): void {
  messages.set(conversationId, [...messagesOf(conversationId), ...exchange]);
  const index = conversations.findIndex((item) => item.id === conversationId);
  const last = exchange[exchange.length - 1];
  if (index >= 0 && last) {
    conversations[index] = {
      ...conversations[index],
      updatedAt: new Date().toISOString(),
      lastMessagePreview: last.content.replace(/\*\*/g, '').slice(0, 120) || conversations[index].lastMessagePreview,
    };
  }
}
