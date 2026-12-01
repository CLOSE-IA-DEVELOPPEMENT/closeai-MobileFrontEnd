export type SpaceLanguage = 'fr' | 'en';
export type SpaceVisibility = 'school' | 'private';
export type FolderTone = 'bordeaux' | 'orange' | 'jaune' | 'brun';

// Un espace tel qu'il est enregistré.
export type Space = {
  id: string;
  name: string;
  description: string;
  language: SpaceLanguage;
  visibility: SpaceVisibility;
  createdAt: string;
};

// Un espace tel qu'il est affiché : les compteurs viennent de la fonctionnalité documents.
export type SpaceSummary = Space & {
  documentCount: number;
  processingCount: number;
};

export type NewSpaceInput = {
  name: string;
  description: string;
  language: SpaceLanguage;
  visibility: SpaceVisibility;
};
