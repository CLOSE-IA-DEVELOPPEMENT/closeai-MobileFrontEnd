import { fetch as streamingFetch } from 'expo/fetch';
import { apiBaseUrl, getAccessToken, isApiConfigured, notifyUnauthorized } from './httpClient';
import { CLIENT_ERROR, type ChatMockScenario, type StreamEvent, type StreamOutcome } from './sseClient.types';
import { toStreamEvent } from './sseEvents';
import { createSseParser } from './sseParser';

// Données simulées : chargées seulement en développement, jamais dans l'application publiée.
const mock: typeof import('./mocks/sseMock') | null = __DEV__ ? require('./mocks/sseMock') : null;


const IDLE_TIMEOUT_MS = 45_000;

export type StreamRequest = {
  conversationId: string;
  question: string;
  onEvent: (event: StreamEvent) => void;
  // Pour arrêter la génération : controller.abort().
  signal?: AbortSignal;
  // Mode simulé seulement : choisit le scénario joué.
  scenario?: ChatMockScenario;
  // Langue imposée pour la réponse (« fr », « en »…). Absente : langue de la question.
  language?: string;
  // Identifiant de la question côté téléphone : le serveur ne la traite qu'une fois si elle est renvoyée.
  clientMessageId?: string;
  // Réglages pour les tests.
  idleTimeoutMs?: number;
  mockTimeScale?: number;
};


export async function streamAnswer(request: StreamRequest): Promise<StreamOutcome> {
  const { onEvent, signal } = request;
  let outcome: StreamOutcome | null = null;

  const emit = (event: StreamEvent) => {
    if (outcome !== null) return; // plus rien après l'événement final
    if (event.type === 'done') outcome = 'done';
    if (event.type === 'error') outcome = 'error';
    onEvent(event);
  };

  if (signal?.aborted) return 'aborted';

  if (!isApiConfigured) {
    if (!mock) {
      emit({ type: 'error', code: CLIENT_ERROR.network, message: 'API non configurée.' });
      return 'error';
    }
    try {
      await mock.runMockScenario(
        request.scenario ?? mock.defaultMockScenario(),
        emit,
        signal,
        request.mockTimeScale,
      );
    } catch {
      return 'aborted';
    }
    return outcome ?? 'aborted';
  }

  // Minuteur d'inactivité : relance à chaque octet reçu.
  const controller = new AbortController();
  const forwardAbort = () => controller.abort();
  signal?.addEventListener('abort', forwardAbort, { once: true });
  let timedOut = false;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  const armIdleTimer = () => {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, request.idleTimeoutMs ?? IDLE_TIMEOUT_MS);
  };

  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  try {
    armIdleTimer();
    const token = getAccessToken();
    const response = await streamingFetch(
      `${apiBaseUrl}/conversations/${encodeURIComponent(request.conversationId)}/messages`,
      {
        method: 'POST',
        headers: {
          Accept: 'text/event-stream',
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          question: request.question,
          ...(request.language ? { language: request.language } : {}),
          ...(request.clientMessageId ? { clientMessageId: request.clientMessageId } : {}),
        }),
        signal: controller.signal,
      },
    );

    if (!response.ok) {
      emit(await readHttpError(response));
      return 'error';
    }
    if (!response.body) {
      emit({ type: 'error', code: CLIENT_ERROR.unsupported, message: 'Lecture du flux impossible.' });
      return 'error';
    }

    const activeReader = response.body.getReader();
    reader = activeReader;
    const decoder = new TextDecoder('utf-8');
    const parser = createSseParser((raw) => {
      const event = toStreamEvent(raw);
      if (event) emit(event);
    });

    for (;;) {
      const { done, value } = await activeReader.read();
      if (done) break;
      armIdleTimer();
      // « stream: true » : un caractère accentué coupé entre deux morceaux est recomposé.
      parser.push(decoder.decode(value, { stream: true }));
    }
    parser.push(decoder.decode());
    parser.flush();

    if (outcome === null) {
      emit({ type: 'error', code: CLIENT_ERROR.interrupted, message: 'Le flux s’est arrêté avant la fin.' });
    }
  } catch {
    if (timedOut) {
      emit({ type: 'error', code: CLIENT_ERROR.timeout, message: 'Le serveur ne répond plus.' });
    } else if (signal?.aborted) {
      return 'aborted';
    } else {
      emit({ type: 'error', code: CLIENT_ERROR.network, message: 'Connexion perdue.' });
    }
  } finally {
    if (idleTimer) clearTimeout(idleTimer);
    signal?.removeEventListener('abort', forwardAbort);
    reader?.cancel().catch(() => {});
  }
  return outcome ?? 'aborted';
}

// Erreur renvoyée AVANT le début du flux : réponse JSON ordinaire { statusCode, code, message }.
async function readHttpError(response: Awaited<ReturnType<typeof streamingFetch>>): Promise<StreamEvent> {
  let code = `HTTP_${response.status}`;
  let message = '';
  try {
    const body: unknown = JSON.parse(await response.text());
    if (typeof body === 'object' && body !== null) {
      const record = body as Record<string, unknown>;
      if (typeof record.code === 'string') code = record.code;
      if (typeof record.message === 'string') message = record.message;
    }
  } catch {
    // corps absent ou pas du JSON : on garde le code HTTP
  }
  if (response.status === 401) {
    code = code.startsWith('HTTP_') ? 'UNAUTHENTICATED' : code;
    notifyUnauthorized(code);
  }
  return { type: 'error', code, message };
}