import type { DocumentTarget } from '@/shared/navigation/routes';

type RawParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined): string =>
  (Array.isArray(value) ? value[0] : value) ?? '';


export function parseDocumentTarget(params: RawParams): DocumentTarget {
  const page = Number.parseInt(first(params.page), 10);
  return {
    documentId: first(params.id),
    spaceId: first(params.spaceId),
    name: first(params.name),
    kind: first(params.kind) === 'image' ? 'image' : 'pdf',
    page: Number.isFinite(page) && page >= 1 ? page : null,
    version: first(params.version) || null,
  };
}