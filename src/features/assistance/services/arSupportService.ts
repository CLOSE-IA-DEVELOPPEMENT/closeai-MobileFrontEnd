import { NativeModules, Platform } from 'react-native';

// La vue 3D demande un téléphone compatible ARCore et une application construite avec ViroReact.
// On vérifie le module natif avant de charger la bibliothèque : une ancienne version installée ne plante pas.
export async function isAr3dSupported(): Promise<boolean> {
  if (Platform.OS !== 'android' || !NativeModules.VRTARSceneNavigatorModule) return false;
  try {
    const { isARSupportedOnDevice } = await import('@reactvision/react-viro');
    return (await isARSupportedOnDevice()).isARSupported;
  } catch {
    return false; // téléphone non compatible : la vue QR code reste disponible
  }
}
