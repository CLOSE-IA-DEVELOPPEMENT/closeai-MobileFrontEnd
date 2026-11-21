import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import type { NewSpaceInput, Space, SpaceSummary } from '../models/space.type';
import { listSpaces, newId, saveSpace } from '../services/spaceService';
import { toSpaceSummary } from './toSpaceSummary';

export function useSpacesViewModel() {
  const [spaces, setSpaces] = useState<SpaceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Recharge la liste à chaque retour sur l'écran (par exemple après un import),
  // pour que les compteurs de documents restent justes.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      listSpaces()
        .then((stored) => Promise.all(stored.map(toSpaceSummary)))
        .then((loaded) => {
          if (cancelled) return;
          setSpaces(loaded);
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
    }, []),
  );

  // Lève une erreur si l'enregistrement échoue : c'est à la vue de la signaler.
  const createSpace = useCallback(async (input: NewSpaceInput) => {
    const space: Space = {
      id: newId(),
      name: input.name,
      description: input.description,
      language: input.language,
      visibility: input.visibility,
      createdAt: new Date().toISOString(),
    };
    await saveSpace(space);
    setSpaces((previous) => [...previous, { ...space, documentCount: 0, processingCount: 0 }]);
  }, []);

  return { spaces, loading, error, createSpace };
}
