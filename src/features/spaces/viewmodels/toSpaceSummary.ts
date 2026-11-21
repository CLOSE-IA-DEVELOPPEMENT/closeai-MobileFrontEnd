import { isFinalStatus, listDocuments } from '@/features/documents';
import type { Space, SpaceSummary } from '../models/space.type';

// Ajoute à un espace le nombre de ses documents et ceux encore en traitement.
// Si les documents ne peuvent pas être lus, les compteurs restent à zéro.
export async function toSpaceSummary(space: Space): Promise<SpaceSummary> {
  try {
    const documents = await listDocuments(space.id);
    return {
      ...space,
      documentCount: documents.length,
      processingCount: documents.filter((doc) => !isFinalStatus(doc.status)).length,
    };
  } catch {
    return { ...space, documentCount: 0, processingCount: 0 };
  }
}
