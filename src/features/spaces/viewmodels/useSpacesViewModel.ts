import { useAuth } from '@/features/auth';
import { useStrings } from '@/i18n';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { isSpacesError, type Space, type SpacesErrorKind } from '../models/space.type';
import { listSpaces } from '../services/spaceService';


type LoadMode = 'initial' | 'pull' | 'silent';

export function useSpacesViewModel() {
  const t = useStrings();
  const { user } = useAuth();
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<SpacesErrorKind | null>(null);

  const inFlight = useRef(false);
  const isFocused = useRef(false);
  const loadedOnce = useRef(false);

  const load = useCallback(async (mode: LoadMode) => {
    if (inFlight.current) return;
    inFlight.current = true;
    if (mode === 'pull') setIsRefreshing(true);

    try {
      const data = await listSpaces();
      if (!isFocused.current) return;
      setSpaces(data);
      setError(null);
    } catch (caught) {
      if (!isFocused.current) return;
      // Rechargement silencieux : une erreur passagère ne remplace pas la liste affichée.
      if (mode !== 'silent') setError(isSpacesError(caught) ? caught.kind : 'unknown');
    } finally {
      inFlight.current = false;
      if (isFocused.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  // La liste est rechargée à chaque retour sur l'écran : un espace publié entre-temps apparaît.
  useFocusEffect(
    useCallback(() => {
      isFocused.current = true;
      void load(loadedOnce.current ? 'silent' : 'initial');
      loadedOnce.current = true;
      return () => {
        isFocused.current = false;
      };
    }, [load]),
  );

  const refresh = useCallback(() => load('pull'), [load]);

  const retry = useCallback(() => {
    setError(null);
    setIsLoading(true);
    void load('initial');
  }, [load]);

  // Tous mes groupes, même ceux qui n'ouvrent encore aucun espace (compteur à 0).
  const groups = useMemo(() => {
    const names = new Set([...(user?.groups ?? []), ...spaces.flatMap((space) => space.groups ?? [])]);
    return [...names]
      .sort((a, b) => a.localeCompare(b))
      .map((name) => ({ name, count: spaces.filter((space) => space.groups?.includes(name)).length }));
  }, [user?.groups, spaces]);

  // Un groupe quitté entre-temps ne doit pas laisser un filtre invisible.
  const group = groups.some(({ name }) => name === selectedGroup) ? selectedGroup : null;
  const visibleSpaces = group ? spaces.filter((space) => space.groups?.includes(group)) : spaces;

  const subtitle = isLoading
    ? t.spaces.subtitleLoading
    : error && spaces.length === 0
      ? ''
      : t.spaces.subtitle(visibleSpaces.length);

  return { spaces, visibleSpaces, groups, group, setGroup: setSelectedGroup, subtitle, isLoading, isRefreshing, error, refresh, retry };
}