import { getStrings } from '@/i18n';
import type { Space } from '../models/space.type';

// Ligne de détails d'un espace : « 12 documents · Français · École ».
// Le nombre de documents est omis quand le serveur ne le communique pas.
export function spaceDetailsLine(space: Space): string {
  const parts = [
    space.documentCount === null ? null : getStrings().spaces.documentsCount(space.documentCount),
    getStrings().spaces.language[space.language],
    getStrings().spaces.visibility[space.visibility],
  ];
  return parts.filter(Boolean).join(' · ');
}