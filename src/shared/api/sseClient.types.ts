import type { Reference } from '@/features/references';

export type StreamEvent =
  | { type: 'text'; delta: string }          
  | { type: 'references'; items: Reference[] } 
  | { type: 'insufficient' }                 
  | { type: 'done' }                        
  | { type: 'error'; kind: 'network' | 'forbidden' | 'rate_limited' | 'unavailable' | 'unknown' };