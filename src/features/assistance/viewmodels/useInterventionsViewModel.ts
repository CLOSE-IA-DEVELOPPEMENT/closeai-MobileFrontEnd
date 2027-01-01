import { routes } from '@/shared/navigation/routes';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { assistanceErrorKind, type AssistanceErrorKind, type Intervention } from '../models/assistance.type';
import { listInterventions } from '../services/assistanceService';

// Historique des interventions, page par page.
export function useInterventionsViewModel() {
  const router = useRouter();
  const [items, setItems] = useState<Intervention[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<AssistanceErrorKind | null>(null);
  const nextPage = useRef<number | null>(1);
  const inFlight = useRef(false);

  const loadMore = useCallback(async () => {
    const page = nextPage.current;
    if (page === null || inFlight.current) return;
    inFlight.current = true;
    try {
      const result = await listInterventions(page);
      nextPage.current = result.hasMore ? page + 1 : null;
      setItems((previous) => {
        const known = new Set(previous.map((item) => item.id));
        return [...previous, ...result.items.filter((item) => !known.has(item.id))];
      });
      setError(null);
    } catch (caught) {
      setError(assistanceErrorKind(caught));
    } finally {
      inFlight.current = false;
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMore();
  }, [loadMore]);

  return {
    items,
    isLoading,
    error,
    loadMore,
    goBack: () => (router.canGoBack() ? router.back() : router.replace(routes.assistanceAR)),
  };
}
