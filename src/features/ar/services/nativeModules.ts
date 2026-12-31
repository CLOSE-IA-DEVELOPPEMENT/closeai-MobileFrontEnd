// Les modules natifs (caméra, localisation) sont chargés à la demande : si l'APK installé est
// ancien et ne les contient pas, l'application affiche « mise à jour nécessaire » au lieu de planter.
type CameraModule = typeof import('expo-camera');
type LocationModule = typeof import('expo-location');

let camera: CameraModule | null | undefined;
let location: LocationModule | null | undefined;

export function loadCamera(): CameraModule | null {
  if (camera !== undefined) return camera;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    camera = require('expo-camera') as CameraModule;
    if (!camera.CameraView) camera = null;
  } catch {
    camera = null;
  }
  return camera;
}

export function loadLocation(): LocationModule | null {
  if (location !== undefined) return location;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    location = require('expo-location') as LocationModule;
    if (!location.watchHeadingAsync) location = null;
  } catch {
    location = null;
  }
  return location;
}
