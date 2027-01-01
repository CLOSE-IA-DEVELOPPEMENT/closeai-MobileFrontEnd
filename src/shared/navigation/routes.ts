import type { Href } from 'expo-router';

export type SoonTopic = 'assistanceAR' | 'notifications' | 'history';
const soon = (topic: SoonTopic): Href => ({ pathname: '/coming-soon', params: { topic } });

// Ce qu'il faut pour ouvrir un document dans le visualiseur.
export type DocumentTarget = {
  documentId: string;
  spaceId: string;
  name: string;
  kind: 'pdf' | 'image';
  page: number | null;
  version: string | null;
  // Si le document est ouvert depuis une réponse : numéro de la source et passage cité.
  marker?: number | null;
  excerpt?: string | null;
};

export const routes = {
  splash: '/',
  onboarding: '/onboarding',
  login: '/login',
  home: '/home',
  spaces: '/spaces',
  spaceDetail: (id: string): Href => ({ pathname: '/spaces/[id]', params: { id } }),
  reference: (id: string): Href => ({ pathname: '/references/[id]', params: { id } }),

  document: (target: DocumentTarget): Href => ({
    pathname: '/documents/[id]',
    params: {
      id: target.documentId,
      spaceId: target.spaceId,
      name: target.name,
      kind: target.kind,
      page: target.page === null ? '' : String(target.page),
      version: target.version ?? '',
      marker: target.marker ? String(target.marker) : '',
      excerpt: (target.excerpt ?? '').slice(0, 500),
    },
  }),

  // Scan de documents, codes QR, guide des lieux et objets 3D.
  scannerAR: '/ar',
  // Assistance sur un équipement : QR code, étapes, preuves et intervention.
  assistanceAR: '/assistance',
  assistanceHistory: '/assistance/history',
  assistance: (spaceId: string, equipmentId?: string): Href => ({
    pathname: '/assistance/[spaceId]',
    params: equipmentId ? { spaceId, equipmentId } : { spaceId },
  }),
  profile: '/profile',
  search: '/search',
  conversations: '/conversations',
  conversation: (id: string, spaceId?: string): Href => ({
    pathname: '/conversations/[id]',
    params: spaceId ? { id, spaceId } : { id },
  }),
  savedAnswers: '/saved',
  reports: '/reports',
  offlineSync: '/offline',
  syncStatus: '/sync-status',
  pendingQuestions: '/pending',
  // « new » = brouillon : la conversation est créée à l'envoi de la première question.
  newConversation: { pathname: '/conversations/[id]', params: { id: 'new' } } as Href,
  notifications: '/notifications',
  history: '/history',
  settings: '/settings',
  about: '/legal',
} as const;