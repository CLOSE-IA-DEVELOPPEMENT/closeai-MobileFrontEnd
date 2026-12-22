import type { Reference } from '../models/reference.type';

export const MOCK_REFERENCES: Reference[] = [
  {
    id: 'ref-1', marker: 1, documentId: 'doc-1', spaceId: 'space-1',
    documentName: 'Reglement_interieur_2026.pdf', version: 'v2', kind: 'pdf', page: 3,
    excerpt: 'Tout retard supérieur à quinze minutes doit être justifié auprès de la scolarité.',
  },
  {
    id: 'ref-2', marker: 2, documentId: 'doc-3', spaceId: 'space-1',
    documentName: 'Photo_tableau.jpg', version: 'v1', kind: 'image', page: null,
    excerpt: 'Planning des examens : session de janvier, salle B12.',
  },
];