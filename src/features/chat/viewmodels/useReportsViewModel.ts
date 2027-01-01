import { useAuth } from '@/features/auth';
import { quietly } from '@/features/offline/services/network';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { isChatError, type ChatError, type ReportedAnswer } from '../models/chat.types';
import { listMyReports } from '../services/conversationService';
import { hideReport } from '../services/messageActionService';
import { markRepliesSeen } from '../services/reportSeenStore';

export function useReportsViewModel() {
  const userId = useAuth().user?.id;
  const [items, setItems] = useState<ReportedAnswer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<ChatError['kind'] | null>(null);
  const focused = useRef(false);

  const load = useCallback(async () => {
    try {
      const reports = await listMyReports();
      if (userId) await quietly(markRepliesSeen(userId, reports));
      if (!focused.current) return;
      setItems(reports);
      setError(null);
    } catch (caught) {
      if (focused.current) setError(isChatError(caught) ? caught.kind : 'unknown');
    } finally {
      if (focused.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      void load();
      return () => {
        focused.current = false;
      };
    }, [load]),
  );

  // La ligne disparaît tout de suite, et revient à sa place si le serveur refuse.
  const remove = useCallback(
    async (item: ReportedAnswer): Promise<boolean> => {
      setItems((current) => current.filter((other) => other.id !== item.id));
      try {
        await hideReport(item.id);
        return true;
      } catch {
        if (focused.current) void load();
        return false;
      }
    },
    [load],
  );

  return {
    items,
    remove,
    isLoading,
    isRefreshing,
    error,
    refresh: () => {
      setIsRefreshing(true);
      void load();
    },
    retry: () => {
      setError(null);
      setIsLoading(true);
      void load();
    },
  };
}
