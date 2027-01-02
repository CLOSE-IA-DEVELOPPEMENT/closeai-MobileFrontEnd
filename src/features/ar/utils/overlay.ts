// Place des cadres (en pixels de la photo) sur la photo affichée à l'écran.
export type Box = { x: number; y: number; w: number; h: number };
export type Fit = { scale: number; offsetX: number; offsetY: number };

// Photo affichée en « contain » : entière, centrée, avec des marges.
export function fitContain(imageW: number, imageH: number, boxW: number, boxH: number): Fit {
  if (imageW <= 0 || imageH <= 0 || boxW <= 0 || boxH <= 0) return { scale: 1, offsetX: 0, offsetY: 0 };
  const scale = Math.min(boxW / imageW, boxH / imageH);
  return { scale, offsetX: (boxW - imageW * scale) / 2, offsetY: (boxH - imageH * scale) / 2 };
}

export function mapBox(box: Box, fit: Fit, padding = 3): Box {
  return {
    x: fit.offsetX + box.x * fit.scale - padding,
    y: fit.offsetY + box.y * fit.scale - padding,
    w: box.w * fit.scale + padding * 2,
    h: box.h * fit.scale + padding * 2,
  };
}
