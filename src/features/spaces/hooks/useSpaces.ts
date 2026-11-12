import { useCallback, useEffect, useState } from 'react';
import { listSpaces, newId, saveSpace } from '../storage/spaceStorage';
import type { NewSpaceInput, Space } from '../types';

export function useSpaces() {
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Chargement initial. Le drapeau « cancelled » évite une mise à jour après démontage.
  useEffect(() => {
    let cancelled = false;
    listSpaces()
      .then((loaded) => {
        if (!cancelled) {
          setSpaces(loaded);
          setError(false);
        }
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
  }, []);

  // Lève une erreur si l'enregistrement échoue : c'est à l'appelant de la signaler.
  const createSpace = useCallback(async (input: NewSpaceInput) => {
    const space: Space = {
      id: newId(),
      name: input.name,
      description: input.description,
      language: input.language,
      visibility: input.visibility,
      createdAt: new Date().toISOString(),
      documentCount: 0,
      processingCount: 0,
    };
    await saveSpace(space);
    setSpaces((previous) => [...previous, space]);
  }, []);

  return { spaces, loading, error, createSpace };
}
