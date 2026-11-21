import type { FolderTone } from '../models/space.type';

const FOLDER_TONES: FolderTone[] = ['blue', 'green', 'sand'];

// Les espaces alternent les trois couleurs, dans l'ordre d'affichage.
export function toneFor(index: number): FolderTone {
  return FOLDER_TONES[index % FOLDER_TONES.length];
}
