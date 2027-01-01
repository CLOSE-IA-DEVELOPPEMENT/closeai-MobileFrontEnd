import { useEffect, useRef, useState } from 'react';
import { smoothHeading } from '../utils/geo';
import { loadLocation } from '../services/nativeModules';

export type HeadingState =
  | { status: 'starting' }
  | { status: 'need_permission'; request: () => void }
  | { status: 'unavailable' }
  | { status: 'ready'; heading: number; accuracy: number };

// Cap du téléphone (0 = nord) depuis la boussole du système, lissé pour que les flèches ne tremblent pas.
export function useHeading(active: boolean): HeadingState {
  const [state, setState] = useState<HeadingState>({ status: 'starting' });
  const smoothed = useRef<number | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!active) return;
    const Location = loadLocation();
    if (!Location) {
      setState({ status: 'unavailable' });
      return;
    }
    let cancelled = false;
    let subscription: { remove: () => void } | null = null;

    (async () => {
      try {
        let permission = await Location.getForegroundPermissionsAsync();
        if (!permission.granted && permission.canAskAgain && attempt > 0) {
          permission = await Location.requestForegroundPermissionsAsync();
        }
        if (cancelled) return;
        if (!permission.granted) {
          setState({ status: 'need_permission', request: () => setAttempt((n) => n + 1) });
          return;
        }
        subscription = await Location.watchHeadingAsync((reading) => {
          // Cap vrai si connu (localisation active), sinon cap magnétique.
          const raw = reading.trueHeading >= 0 ? reading.trueHeading : reading.magHeading;
          smoothed.current = smoothHeading(smoothed.current, raw);
          setState({ status: 'ready', heading: smoothed.current, accuracy: reading.accuracy });
        });
        if (cancelled) subscription.remove();
      } catch {
        if (!cancelled) setState({ status: 'unavailable' });
      }
    })();

    return () => {
      cancelled = true;
      subscription?.remove();
      smoothed.current = null;
    };
  }, [active, attempt]);

  return state;
}
