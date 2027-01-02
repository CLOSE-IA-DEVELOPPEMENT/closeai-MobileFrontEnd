import { useCameraPermissions } from 'expo-camera';
import { useCallback } from 'react';
import { Linking } from 'react-native';

// Autorisation de la caméra : demandée une fois ; après un refus définitif, on ouvre les réglages.
export function useCameraAccess() {
  const [permission, requestPermission] = useCameraPermissions();
  const canAskAgain = permission?.canAskAgain ?? true;

  const allow = useCallback(() => {
    if (canAskAgain) void requestPermission();
    else void Linking.openSettings();
  }, [canAskAgain, requestPermission]);

  return { isReady: permission !== null, isGranted: permission?.granted ?? false, canAskAgain, allow };
}
