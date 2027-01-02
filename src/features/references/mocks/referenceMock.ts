import { createReferencesError, type Reference } from '../models/reference.type';


const REFERENCES: Reference[] = [
  {
    id: 'r_demo_1',
    marker: 1,
    documentId: 'src_demo_reglement',
    spaceId: 'sp_demo',
    documentName: 'Reglement_interieur_2026.pdf',
    version: '2',
    kind: 'pdf',
    page: 3,
    excerpt: 'Toute absence doit être signalée à l’établissement dans un délai de 24 heures.',
  },
  {
    id: 'r_demo_2',
    marker: 2,
    documentId: 'src_demo_charte',
    spaceId: 'sp_demo',
    documentName: 'Charte_vie_scolaire.pdf',
    version: '1',
    kind: 'pdf',
    page: 4,
    excerpt: 'Une absence de plus de 3 jours doit être justifiée par un document officiel.',
  },
  {
    id: 'r_demo_image',
    marker: 3,
    documentId: 'src_demo_plan',
    spaceId: 'sp_demo',
    documentName: 'Plan_evacuation_batiment_A.jpg',
    version: '1',
    kind: 'image',
    page: null,
    excerpt: 'Plan d’évacuation du bâtiment A, premier étage : sorties de secours à l’est et à l’ouest.',
  },
];

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}


export async function getReferenceMock(id: string): Promise<Reference> {
  await wait(400);
  if (process.env.EXPO_PUBLIC_MOCK_REFERENCES_ERROR === 'true') throw createReferencesError('network');
  if (id === 'r_demo_forbidden') throw createReferencesError('forbidden');
  const found = REFERENCES.find((reference) => reference.id === id);
  if (!found) throw createReferencesError('not_found');
  return found;
}