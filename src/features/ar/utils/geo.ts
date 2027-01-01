// Calculs de direction pour le guidage. Repère : x vers l'est, y vers le nord (en mètres).
// Un cap est un angle en degrés : 0 = nord, 90 = est, 180 = sud, 270 = ouest.
export type Point = { x: number; y: number };

export function normalize360(angle: number): number {
  return ((angle % 360) + 360) % 360;
}

// Ramène un angle dans ]-180 ; 180] : négatif = à gauche, positif = à droite.
export function normalize180(angle: number): number {
  const value = normalize360(angle);
  return value > 180 ? value - 360 : value;
}

export function distanceBetween(from: Point, to: Point): number {
  return Math.hypot(to.x - from.x, to.y - from.y);
}

export function bearingBetween(from: Point, to: Point): number {
  return normalize360((Math.atan2(to.x - from.x, to.y - from.y) * 180) / Math.PI);
}

// Angle entre la direction du téléphone et la cible (négatif = tourner à gauche).
export function relativeAngle(bearing: number, heading: number): number {
  return normalize180(bearing - heading);
}

// Lissage d'un cap : prend le chemin le plus court (359° -> 1° ne repasse pas par 180°).
export function smoothHeading(previous: number | null, next: number, factor = 0.25): number {
  if (previous === null) return normalize360(next);
  return normalize360(previous + factor * normalize180(next - previous));
}

// Position horizontale (0 à width) d'une étiquette dans l'image de la caméra.
// Renvoie null si la cible est hors du champ de vision.
export function screenX(relative: number, fieldOfView: number, width: number): number | null {
  const half = fieldOfView / 2;
  if (Math.abs(relative) > half) return null;
  return width / 2 + (relative / half) * (width / 2);
}

export function roundDistance(meters: number): number {
  if (meters < 10) return Math.round(meters * 2) / 2;
  return Math.round(meters);
}
