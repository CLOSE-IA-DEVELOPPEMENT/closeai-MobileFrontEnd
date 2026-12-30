import { useAuth } from '@/features/auth';
import { listConversations, type Conversation } from '@/features/chat';
import { useConnectionStatus } from '@/features/connection';
import { useSyncSnapshot } from '@/features/offline';
import { useSpacesViewModel } from '@/features/spaces';
import { useStrings } from '@/i18n';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getInitials } from '../utils/initials';

// Données de l'accueil. Tout est relu à chaque retour sur l'écran (et en tirant la liste vers le bas) :
// les discussions, les espaces et le profil (rôle, groupes) ne restent jamais figés.
export function useHomeViewModel() {
  const t = useStrings();
  const { user, refreshProfile } = useAuth();
  const connection = useConnectionStatus();
  const spacesVm = useSpacesViewModel();
  const { spaces, isLoading, refresh: refreshSpaces } = spacesVm;

  // Quand une synchronisation avance ou se termine, les espaces gardés sur le téléphone sont relus.
  const sync = useSyncSnapshot();
  const syncMarker = `${sync.phase}:${sync.steps.spaces.state}:${sync.steps.documents.done}`;
  const lastMarker = useRef(syncMarker);
  useEffect(() => {
    if (lastMarker.current === syncMarker) return;
    lastMarker.current = syncMarker;
    if (sync.phase === 'done' || sync.phase === 'cancelled' || sync.phase === 'error') void refreshSpaces();
  }, [syncMarker, sync.phase, refreshSpaces]);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [hasMoreConversations, setHasMoreConversations] = useState(false);
  const [conversationsLoading, setConversationsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const inFlight = useRef(false);

  const loadConversations = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const page = await listConversations();
      setConversations(page.items);
      setHasMoreConversations(page.nextCursor !== null);
    } catch {
      // Erreur passagère : on garde la liste déjà affichée.
    } finally {
      inFlight.current = false;
      setConversationsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadConversations();
      void refreshProfile();
    }, [loadConversations, refreshProfile]),
  );

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([refreshSpaces(), loadConversations(), refreshProfile()]);
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshSpaces, loadConversations, refreshProfile]);

  const displayName = user?.name?.trim() || user?.email.split('@')[0] || null;
  const groups = user?.groups ?? [];
  const recentSpaces = [...spaces]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 2);

  return {
    displayName,
    initials: getInitials(displayName),
    photo: user?.photo ?? null,
    roleLabel: user?.role ? t.roles[user.role] : null,
    groupLabel: groups.length === 0 ? null : groups.length === 1 ? t.home.group(groups[0]) : t.home.groups(groups.join(', ')),
    connection,
    loading: isLoading && conversationsLoading,
    refreshing: isRefreshing,
    refresh,
    stats: {
      documents: spaces.reduce((total, space) => total + (space.documentCount ?? 0), 0),
      // La liste est paginée : « 20+ » quand il en reste d'autres sur le serveur.
      discussions: hasMoreConversations ? `${conversations.length}+` : conversations.length,
      // Espaces gardés sur le téléphone.
      offline: spaces.filter((space) => space.availableOffline).length,
    },
    recentConversations: conversations.slice(0, 3),
    recentSpaces,
  };
}
