import type { BarcodeScanningResult } from 'expo-camera';
import { useCallback, useEffect, useRef, useState } from 'react';
import { anchorFrom, type Anchor } from '../utils/anchor';
import { parseEquipmentCode } from '../utils/equipmentCode';

const LOST_AFTER_MS = 900;

type Options = {
  // Équipement affiché : seul son QR code déplace la carte.
  equipmentId: string | null;
  onCode: (data: string) => void;
};

// Suit le QR code image par image. Sans nouvelle image pendant un instant, il est considéré comme perdu.
export function useMarkerTracking({ equipmentId, onCode }: Options) {
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const lostTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTracking = useRef(false);

  const stop = useCallback(() => {
    if (lostTimer.current) clearTimeout(lostTimer.current);
    lostTimer.current = null;
    isTracking.current = false;
    setAnchor(null);
  }, []);

  // Équipement changé ou écran quitté : la position précédente ne vaut plus rien.
  useEffect(() => stop, [equipmentId, stop]);

  const onBarcodeScanned = useCallback(
    (result: BarcodeScanningResult) => {
      if (equipmentId === null || parseEquipmentCode(result.data) !== equipmentId) {
        // Un autre code n'est lu que si celui de l'équipement affiché n'est plus visible.
        if (!isTracking.current) onCode(result.data);
        return;
      }
      const next = anchorFrom(result.cornerPoints ?? [], result.bounds);
      if (!next) return;
      isTracking.current = true;
      setAnchor(next);
      if (lostTimer.current) clearTimeout(lostTimer.current);
      lostTimer.current = setTimeout(stop, LOST_AFTER_MS);
    },
    [equipmentId, onCode, stop],
  );

  return { anchor, onBarcodeScanned };
}
