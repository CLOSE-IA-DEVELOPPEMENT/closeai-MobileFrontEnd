// Données simulées de l'assistance AR. Chargé en développement seulement (voir assistanceService.ts).
// QR code reconnu : closeia:equipment:11111111-1111-4111-8111-111111111111
import {
  createAssistanceError,
  type AssistanceAnswer,
  type Equipment,
  type Intervention,
  type InterventionPage,
} from '../models/assistance.type';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const proof = (page: number) => ({
  id: 'doc-1',
  title: 'Notice du vidéoprojecteur',
  version: '1',
  mimeType: 'application/pdf',
  page,
});

let equipment: Equipment = {
  id: '11111111-1111-4111-8111-111111111111',
  spaceId: 'space-1',
  name: 'Vidéoprojecteur',
  description: 'Projecteur de la salle informatique.',
  location: 'Salle informatique',
  steps: [
    { id: 'step-1', title: 'Allumer', instruction: 'Appuyez une fois sur le bouton Power, puis attendez le voyant vert.', warning: null, proof: proof(1) },
    { id: 'step-2', title: 'Nettoyer le filtre', instruction: 'Ouvrez la trappe de gauche et retirez le filtre.', warning: 'Débranchez l’appareil et attendez 10 minutes.', proof: proof(2) },
  ],
};

export async function listEquipmentsMock(spaceId: string): Promise<Equipment[]> {
  await wait(400);
  equipment = { ...equipment, spaceId };
  return [equipment];
}

export async function getEquipmentMock(id: string): Promise<Equipment> {
  await wait(400);
  if (id !== equipment.id) throw createAssistanceError('not_found');
  return equipment;
}

export async function askAssistantMock(question: string): Promise<AssistanceAnswer> {
  await wait(1500);
  if (/prix|météo/i.test(question)) {
    return { hasProof: false, text: 'Les documents de cet espace ne contiennent pas la réponse.', sources: [] };
  }
  return {
    hasProof: true,
    text: 'Débranchez l’appareil, attendez 10 minutes, puis retirez le filtre par la trappe de gauche [1].',
    sources: [{ id: 'ref-1', marker: 1, excerpt: 'Attendre 10 minutes avant d’ouvrir la trappe du filtre.', document: proof(2) }],
  };
}

// Gardées en mémoire pendant la session ; la première est la plus récente.
let interventions: Intervention[] = [];

async function change(update: (current: Intervention) => Partial<Intervention>): Promise<Intervention> {
  await wait(400);
  const [current, ...others] = interventions;
  if (!current || current.completedAt) throw createAssistanceError('finished');
  const next = { ...current, ...update(current) };
  interventions = [next, ...others];
  return next;
}

export async function startInterventionMock(): Promise<Intervention> {
  await wait(400);
  if (!interventions[0] || interventions[0].completedAt) {
    const created: Intervention = {
      id: `intervention-${interventions.length + 1}`,
      equipmentName: equipment.name,
      userName: null,
      confirmedSteps: [],
      photos: [],
      note: null,
      startedAt: new Date().toISOString(),
      completedAt: null,
    };
    interventions = [created, ...interventions];
  }
  return interventions[0];
}

export const confirmStepMock = (stepId: string) =>
  change(({ confirmedSteps }) => ({
    confirmedSteps: [
      ...confirmedSteps.filter((step) => step.stepId !== stepId),
      { stepId, title: equipment.steps.find((step) => step.id === stepId)?.title ?? '' },
    ],
  }));

export const addPhotoMock = (uri: string) =>
  change(({ photos }) => ({ photos: [...photos, { id: `photo-${photos.length + 1}`, url: uri }] }));

export const completeInterventionMock = (note: string) =>
  change(() => ({ note: note || null, completedAt: new Date().toISOString() }));

export async function listInterventionsMock(): Promise<InterventionPage> {
  await wait(400);
  return { items: interventions, hasMore: false };
}
