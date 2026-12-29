export type DocumentFileKind = 'pdf' | 'image';


export type DocumentFileRequest = {
  documentId: string;
  spaceId: string;
  name: string;
  kind: DocumentFileKind;
  version: string | null; 
};

export type DocumentFileErrorKind = 'network' | 'forbidden' | 'not_found' | 'too_large' | 'unknown';
export type DocumentFileError = Error & { kind: DocumentFileErrorKind };

export function createDocumentFileError(kind: DocumentFileErrorKind): DocumentFileError {
  return Object.assign(new Error(kind), { kind });
}

export function isDocumentFileError(value: unknown): value is DocumentFileError {
  return typeof value === 'object' && value !== null && 'kind' in value;
}

export type DocumentFileResult = {
  uri: string;
  fromCache: boolean;
};