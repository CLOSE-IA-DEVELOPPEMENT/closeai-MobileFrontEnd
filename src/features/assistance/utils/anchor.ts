// Calculs de position : où se trouve le QR code à l'écran, et où poser la carte à côté de lui.
export type Point = { x: number; y: number };
export type Size = { width: number; height: number };
export type Anchor = { center: Point; size: number; corners: Point[] };
export type CardPlacement = { x: number; y: number; scale: number };

type Bounds = { origin: Point; size: Size };

const MARGIN = 12;
const REFERENCE_SIZE = 140; // taille du QR code à l'écran pour laquelle la carte est à l'échelle 1

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

function boundsCorners({ origin, size }: Bounds): Point[] {
  return [
    { x: origin.x, y: origin.y },
    { x: origin.x + size.width, y: origin.y },
    { x: origin.x + size.width, y: origin.y + size.height },
    { x: origin.x, y: origin.y + size.height },
  ];
}

// Android et iOS ne donnent pas les coins dans le même ordre : on les trie autour du centre.
export function anchorFrom(cornerPoints: Point[], bounds: Bounds): Anchor | null {
  const points = cornerPoints.length === 4 ? cornerPoints : boundsCorners(bounds);
  const center = {
    x: points.reduce((sum, point) => sum + point.x, 0) / 4,
    y: points.reduce((sum, point) => sum + point.y, 0) / 4,
  };
  const corners = [...points].sort(
    (a, b) => Math.atan2(a.y - center.y, a.x - center.x) - Math.atan2(b.y - center.y, b.x - center.x),
  );
  const perimeter = corners.reduce((sum, corner, index) => {
    const next = corners[(index + 1) % 4];
    return sum + Math.hypot(next.x - corner.x, next.y - corner.y);
  }, 0);
  const size = perimeter / 4;
  return size > 4 ? { center, size, corners } : null;
}

// La carte se pose au-dessus du QR code (en dessous s'il n'y a pas la place), sans sortir de l'écran.
// Elle grandit quand on s'approche et rétrécit quand on s'éloigne.
export function placeCard(anchor: Anchor, card: Size, view: Size): CardPlacement {
  const scale = clamp(anchor.size / REFERENCE_SIZE, 0.8, 1.15);
  const width = card.width * scale;
  const height = card.height * scale;
  const top = Math.min(...anchor.corners.map((corner) => corner.y));
  const bottom = Math.max(...anchor.corners.map((corner) => corner.y));
  const above = top - MARGIN - height;
  const y = above >= MARGIN ? above : bottom + MARGIN;
  const left = clamp(anchor.center.x - width / 2, MARGIN, view.width - width - MARGIN);
  const clampedTop = clamp(y, MARGIN, view.height - height - MARGIN);
  // L'échelle s'applique depuis le centre de la carte : on corrige le décalage.
  return {
    x: left - (card.width - width) / 2,
    y: clampedTop - (card.height - height) / 2,
    scale,
  };
}
