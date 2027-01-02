import { useEffect, useState } from 'react';
import type { ProofImage } from '../models/proof.types';
import { fetchProof } from '../services/proofService';

export type ProofState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; proof: ProofImage }
  | { status: 'error' };

type Params = {
  documentId: string;
  spaceId: string;
  kind: 'pdf' | 'image';
  version: string | null;
  page: number | null;
  excerpt: string | null | undefined;
};

// Cherche la page citée avec le passage entouré. Sans extrait (ouverture simple d'un document), ne fait rien.
export function useProofViewModel({ documentId, spaceId, kind, version, page, excerpt }: Params): ProofState {
  const [state, setState] = useState<ProofState>({ status: 'idle' });
  const text = (excerpt ?? '').trim();

  useEffect(() => {
    if (!text) {
      setState({ status: 'idle' });
      return;
    }
    const controller = new AbortController();
    setState({ status: 'loading' });
    fetchProof({ documentId, spaceId, kind, version, page, excerpt: text }, controller.signal)
      .then((proof) => {
        if (!controller.signal.aborted) setState({ status: 'ready', proof });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'error' });
      });
    return () => controller.abort();
  }, [documentId, spaceId, kind, version, page, text]);

  return state;
}
