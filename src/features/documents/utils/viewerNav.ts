export const MIN_SCALE = 1;
export const MAX_SCALE = 4;
export const SCALE_STEP = 0.5;

export function clampPage(page: number, total: number): number {
  if (total < 1) return 1;
  return Math.min(Math.max(1, Math.round(page)), total);
}

export function nextScale(current: number, direction: 1 | -1): number {
  const next = Math.round((current + direction * SCALE_STEP) * 100) / 100;
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, next));
}


export function primaryAction(params: {
  fromAnswer: boolean;
  citedPage: number | null;
  currentPage: number | null;
}): 'answer' | 'page' | 'other' {
  const { fromAnswer, citedPage, currentPage } = params;
  if (!fromAnswer) return 'other';
  if (citedPage !== null && currentPage !== null && currentPage !== citedPage) return 'page';
  return 'answer';
}