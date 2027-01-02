import type { Reference } from '@/features/references';
import { CLIENT_ERROR, type ChatMockScenario, type StreamEvent } from '../sseClient.types';



const SCENARIOS: ChatMockScenario[] = ['two-citations', 'out-of-corpus', 'network-error', 'slow', 'server-error'];

export function defaultMockScenario(): ChatMockScenario {
  const value = process.env.EXPO_PUBLIC_MOCK_CHAT_SCENARIO as ChatMockScenario | undefined;
  return value && SCENARIOS.includes(value) ? value : 'two-citations';
}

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
];

const ANSWER = [
  'En cas d’absence, ',
  'l’élève doit prévenir ',
  'l’établissement dans les 24 heures ',
  '[1]. ',
  'Une absence de plus de 3 jours ',
  'doit être justifiée ',
  'par un document officiel ',
  '[1] [2].',
];

function abortError(): Error {
  const error = new Error('Aborted');
  error.name = 'AbortError';
  return error;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortError());
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

// Joue un scénario. Rejette avec une AbortError si l'utilisateur arrête.
// timeScale < 1 accélère les pauses (utile pour les tests).
export async function runMockScenario(
  scenario: ChatMockScenario,
  emit: (event: StreamEvent) => void,
  signal?: AbortSignal,
  timeScale = 1,
): Promise<void> {
  const wait = (ms: number) => sleep(ms * timeScale, signal);

  if (scenario === 'server-error') {
    await wait(400);
    emit({ type: 'error', code: 'SERVICE_UNAVAILABLE', message: 'Service indisponible.' });
    return;
  }

  if (scenario === 'out-of-corpus') {
    await wait(900);
    emit({ type: 'insufficient' });
    emit({ type: 'done' });
    return;
  }

  if (scenario === 'slow') await wait(9000); // plus que l'objectif de 8 secondes
  else await wait(700);

  emit({ type: 'references', references: REFERENCES });

  const pieces = scenario === 'network-error' ? ANSWER.slice(0, 4) : ANSWER;
  for (const delta of pieces) {
    await wait(120);
    emit({ type: 'text', delta });
  }

  if (scenario === 'network-error') {
    await wait(300);
    emit({ type: 'error', code: CLIENT_ERROR.network, message: 'Connexion perdue.' });
    return;
  }
  emit({ type: 'done' });
}