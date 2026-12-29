export type ProofDocument = {
  id: string;
  title: string;
  version: string | null;
  mimeType: string;
  page: number | null;
};

export type EquipmentStep = {
  id: string;
  title: string;
  instruction: string;
  warning: string | null;
  proof: ProofDocument | null;
};

export type Equipment = {
  id: string;
  spaceId: string;
  name: string;
  description: string;
  location: string;
  steps: EquipmentStep[];
};

export type AnswerSource = {
  id: string;
  marker: number;
  excerpt: string;
  document: ProofDocument;
};

export type AssistanceAnswer = {
  // Faux quand les documents ne contiennent pas la réponse : l'IA le dit au lieu d'inventer.
  hasProof: boolean;
  text: string;
  sources: AnswerSource[];
};

export type AssistanceErrorKind = 'network' | 'busy' | 'forbidden' | 'not_found' | 'unknown';
export type AssistanceError = Error & { kind: AssistanceErrorKind };

export function createAssistanceError(kind: AssistanceErrorKind): AssistanceError {
  return Object.assign(new Error(kind), { kind });
}

export function assistanceErrorKind(error: unknown): AssistanceErrorKind {
  return typeof error === 'object' && error !== null && 'kind' in error
    ? (error as AssistanceError).kind
    : 'unknown';
}
