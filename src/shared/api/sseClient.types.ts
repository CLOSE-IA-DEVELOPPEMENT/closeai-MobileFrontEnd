import type { Reference } from '@/features/references';


export type StreamEvent =
  | { type: 'text'; delta: string } 
  | { type: 'references'; references: Reference[] } // les sources citées [1] [2]…
  | { type: 'insufficient' } 
  | { type: 'done'; messageId?: string; userMessageId?: string } // fin normale du flux (+ identifiants enregistrés par le serveur)
  | { type: 'error'; message: string; code?: string }; // erreur (serveur ou réseau), voir codes ci-dessous


export const CLIENT_ERROR = {
  network: 'NETWORK_ERROR', 
  interrupted: 'STREAM_INTERRUPTED', 
  timeout: 'STREAM_TIMEOUT', 
  unsupported: 'STREAM_UNSUPPORTED', 
} as const;


export type StreamOutcome = 'done' | 'error' | 'aborted';

// Scénarios du mode simulé (sans EXPO_PUBLIC_API_URL).
export type ChatMockScenario =
  | 'two-citations' 
  | 'out-of-corpus' 
  | 'network-error' 
  | 'slow' // premier texte après plus de 8 secondes
  | 'server-error'; 