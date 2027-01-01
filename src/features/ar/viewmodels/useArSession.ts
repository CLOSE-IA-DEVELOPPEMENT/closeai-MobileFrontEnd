import { useCallback, useEffect, useState } from 'react';
import type { ArMode, ArPlace } from '../models/ar.types';
import { fetchPlaces } from '../services/arService';

// État partagé par les quatre modes : lieux de l'établissement, position de l'élève, destination.
export function useArSession(initialMode: ArMode = 'scan') {
  const [mode, setMode] = useState<ArMode>(initialMode);
  const [places, setPlaces] = useState<ArPlace[]>([]);
  const [demo, setDemo] = useState(false);
  const [placesLoading, setPlacesLoading] = useState(true);
  const [position, setPosition] = useState<ArPlace | null>(null);
  const [destination, setDestination] = useState<ArPlace | null>(null);

  useEffect(() => {
    let active = true;
    fetchPlaces().then((result) => {
      if (!active) return;
      setPlaces(result.places);
      setDemo(result.demo);
      setPlacesLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  // « Vous êtes ici » : l'élève vient de scanner le code d'un lieu.
  const arriveAt = useCallback((place: ArPlace) => {
    setPosition(place);
    setDestination((current) => (current && current.id === place.id ? null : current));
  }, []);

  return { mode, setMode, places, demo, placesLoading, position, arriveAt, destination, setDestination };
}

export type ArSession = ReturnType<typeof useArSession>;
