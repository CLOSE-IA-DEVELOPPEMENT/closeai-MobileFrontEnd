import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import type { SpaceSummary } from '../models/space.type';
import { getSpace } from '../services/spaceService';
import { toSpaceSummary } from './toSpaceSummary';

// L'écran de détail ne gère que l'espace. La liste des documents et l'import
// sont pris en charge par la fonctionnalité documents.
export function useSpaceDetailViewModel(spaceId: string) {
  const [space, setSpace] = useState<SpaceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      getSpace(spaceId)
        .then((stored) => (stored ? toSpaceSummary(stored) : null))
        .then((loaded) => {
          if (cancelled) return;
          setSpace(loaded);
          setError(false);
        })
        .catch(() => {
          if (!cancelled) setError(true);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }, [spaceId]),
  );

  return { space, loading, error };
}
