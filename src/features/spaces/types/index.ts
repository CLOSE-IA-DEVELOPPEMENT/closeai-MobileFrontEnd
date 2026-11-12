export type SpaceLanguage = 'fr' | 'en';
export type SpaceVisibility = 'school' | 'private';
export type FolderTone = 'blue' | 'green' | 'sand';

// Statuts de traitement d'un document, tels qu'affichés dans l'application.
export type DocumentStatus = 'pending' | 'indexing' | 'ocr' | 'available' | 'error';

export type Space = {
  id: string;
  name: string;
  description: string;
  language: SpaceLanguage;
  visibility: SpaceVisibility;
  createdAt: string;
  // Compteurs dénormalisés pour que la liste n'ait pas à relire chaque document.
  documentCount: number;
  processingCount: number;
};

export type NewSpaceInput = {
  name: string;
  description: string;
  language: SpaceLanguage;
  visibility: SpaceVisibility;
};

export type SpaceDocument = {
  id: string;
  spaceId: string;
  name: string;
  extension: string;
  size: number | null;
  createdAt: string;
  status: DocumentStatus;
};
