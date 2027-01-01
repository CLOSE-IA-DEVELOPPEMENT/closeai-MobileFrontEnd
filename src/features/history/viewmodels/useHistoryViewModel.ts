import { listConversations } from '@/features/chat/services/conversationService';
import { useDialog } from '@/shared/dialogs/DialogProvider';
import { routes } from '@/shared/navigation/routes';
import { useStrings } from '@/i18n';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { HistoryFilter, HistoryItem } from '../models/history.types';
import { clearActivity, listActivity, removeActivity, subscribeActivity } from '../services/activityLog';
import { groupHistory } from '../utils/group';

export function useHistoryViewModel() {
  const t = useStrings();
  const router = useRouter();
  const { confirm } = useDialog();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [status, setStatus] = useState<'loading' | 'done' | 'error'>('loading');
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [scanItem, setScanItem] = useState<HistoryItem | null>(null);
  const [menuItem, setMenuItem] = useState<HistoryItem | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setStatus('loading');
    try {
      const [activity, conversations] = await Promise.all([
        listActivity(),
        // Les conversations viennent du service habituel (serveur ou téléphone) ; une panne ne bloque pas le reste.
        listConversations({ limit: 60 }).then((page) => page.items).catch(() => []),
      ]);
      const fromChats: HistoryItem[] = conversations.map((conversation) => ({
        id: `c-${conversation.id}`,
        kind: 'conversation',
        title: conversation.title,
        subtitle: conversation.lastMessagePreview ?? conversation.spaceName,
        at: conversation.updatedAt,
        target: { type: 'conversation', conversationId: conversation.id, spaceId: conversation.spaceId },
      }));
      setItems([...activity, ...fromChats]);
      setStatus('done');
    } catch {
      setStatus('error');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load(true);
    }, [load]),
  );
  useEffect(() => {
    void load();
    return subscribeActivity(() => void load(true));
  }, [load]);

  const sections = useMemo(() => groupHistory(items, filter), [items, filter]);
  const total = useMemo(() => sections.reduce((sum, section) => sum + section.items.length, 0), [sections]);

  const refresh = async () => {
    setRefreshing(true);
    await load(true);
    setRefreshing(false);
  };

  const open = (item: HistoryItem) => {
    const target = item.target;
    switch (target.type) {
      case 'conversation':
        router.push(routes.conversation(target.conversationId, target.spaceId ?? undefined));
        break;
      case 'document':
        router.push(
          routes.document({
            documentId: target.documentId,
            spaceId: target.spaceId,
            name: target.name,
            kind: target.fileKind,
            page: null,
            version: null,
          }),
        );
        break;
      case 'search':
        router.push({ pathname: '/search', params: { q: target.query } });
        break;
      case 'scan':
      case 'qr':
        setScanItem(item);
        break;
    }
  };

  const remove = async (item: HistoryItem) => {
    setMenuItem(null);
    if (item.kind === 'conversation') return; // une conversation se supprime depuis la liste des conversations
    await removeActivity(item.id);
  };

  const clearAll = async () => {
    const accepted = await confirm({
      icon: 'trash-outline',
      danger: true,
      title: t.history.clearTitle,
      message: t.history.clearMessage,
      confirmLabel: t.history.clearConfirm,
      cancelLabel: t.history.cancel,
    });
    if (accepted) await clearActivity();
  };

  return {
    sections,
    total,
    status,
    filter,
    setFilter,
    refreshing,
    refresh,
    retry: () => void load(),
    open,
    remove,
    clearAll,
    hasActivity: items.some((item) => item.kind !== 'conversation'),
    scanItem,
    closeScan: () => setScanItem(null),
    menuItem,
    openMenu: setMenuItem,
    closeMenu: () => setMenuItem(null),
  };
}
