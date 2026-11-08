import type { DocumentStatus, FolderTone } from './types';

const FOLDER_TONES: FolderTone[] = ['blue', 'green', 'sand'];

// Les espaces et les documents alternent les trois couleurs, dans l'ordre d'affichage.
export function toneFor(index: number): FolderTone {
  return FOLDER_TONES[index % FOLDER_TONES.length];
}

// Un document est « en traitement » tant qu'il n'est ni disponible ni en erreur.
export const PROCESSING_STATUSES: DocumentStatus[] = ['pending', 'indexing', 'ocr'];

export const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'heic', 'webp'];
