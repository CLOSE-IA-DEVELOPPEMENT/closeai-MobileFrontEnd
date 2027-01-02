import type { SearchResult } from '../models/search.types';

// Données simulées : utilisées seulement en développement, sans EXPO_PUBLIC_API_URL.
type MockResult = Omit<SearchResult, 'type' | 'origin' | 'title'>;
const RESULTS: MockResult[] = [
  {
    id: 's_1',
    documentId: 'src_09',
    spaceId: 'sp_12',
    spaceName: 'Règlement intérieur',
    documentName: 'Reglement_interieur_2026.pdf',
    version: '2',
    kind: 'pdf',
    page: 12,
    excerpt: "Conformément à l'article 12, toute absence doit être signalée au secrétariat dans un délai de 48 heures.",
  },
  {
    id: 's_2',
    documentId: 'src_10',
    spaceId: 'sp_12',
    spaceName: 'Règlement intérieur',
    documentName: 'Charte_vie_scolaire.pdf',
    version: '1',
    kind: 'pdf',
    page: 4,
    excerpt: "L'article 12 précise les règles d'accès aux salles informatiques et à la bibliothèque.",
  },
  {
    id: 's_3',
    documentId: 'src_21',
    spaceId: 'sp_20',
    spaceName: 'Droit 4ème année',
    documentName: 'Cours_droit_ch2.pdf',
    version: '1',
    kind: 'pdf',
    page: 31,
    excerpt: "Selon l'article 12, les engagements pris par écrit s'appliquent dès leur signature.",
  },
];

export function mockSearch(query: string, spaceId: string | null): SearchResult[] {
  const needle = query.toLowerCase();
  return RESULTS.filter(
    (result) =>
      (spaceId === null || result.spaceId === spaceId) &&
      `${result.documentName} ${result.excerpt}`.toLowerCase().includes(needle),
  ).map((result) => ({ ...result, type: 'passage' as const, origin: 'server' as const, title: result.documentName }));
}
