import { useCallback, useEffect, useState } from 'react';
import { isAr3dSupported } from '../services/arSupportService';

// Vue 3D (repère ancré dans la pièce) : proposée seulement si le téléphone le permet.
export function useAr3d(equipmentId: string | null) {
  const [isSupported, setIsSupported] = useState(false);
  const [activeFor, setActiveFor] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void isAr3dSupported().then((supported) => {
      if (!cancelled) setIsSupported(supported);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Session impossible (ARCore absent ou refusé) : on revient au QR code, sans reproposer la 3D.
  const onUnavailable = useCallback(() => {
    setActiveFor(null);
    setIsSupported(false);
  }, []);

  const isActive = isSupported && equipmentId !== null && activeFor === equipmentId;

  return {
    isAvailable: isSupported && equipmentId !== null,
    isActive,
    toggle: () => setActiveFor(isActive ? null : equipmentId),
    onUnavailable,
  };
}
