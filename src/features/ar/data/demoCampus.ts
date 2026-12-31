import type { ArPlace } from '../models/ar.types';

// Campus d'exemple affiché quand l'établissement n'a pas encore enregistré ses lieux.
// Repère : x vers l'est, y vers le nord, en mètres.
export const DEMO_PLACES: ArPlace[] = [
  { id: 'demo-entree', code: 'ENTREE', name: 'Entrée principale', description: 'Accueil et contrôle des cartes d’élève. Ouvert dès 7 h 00.', x: 0, y: 0, floor: 0 },
  { id: 'demo-secretariat', code: 'SECRETARIAT', name: 'Secrétariat', description: 'Inscriptions, certificats de scolarité et justificatifs d’absence.', x: 12, y: 8, floor: 0 },
  { id: 'demo-vie-scolaire', code: 'VIE-SCOLAIRE', name: 'Vie scolaire', description: 'Absences, retards et discipline. Passage obligatoire après une absence.', x: 22, y: 6, floor: 0 },
  { id: 'demo-cantine', code: 'CANTINE', name: 'Cantine', description: 'Service de 12 h 00 à 13 h 30.', x: -18, y: 14, floor: 0 },
  { id: 'demo-biblio', code: 'BIBLIO', name: 'Bibliothèque', description: 'Prêt de livres et salle de travail silencieuse.', x: 30, y: 30, floor: 1 },
  { id: 'demo-lab', code: 'LABO', name: 'Laboratoire de physique', description: 'TP de physique-chimie. Blouse obligatoire.', x: 14, y: 36, floor: 1 },
  { id: 'demo-salle12', code: 'SALLE-12', name: 'Salle 12', description: 'Salle de cours du premier étage.', x: -6, y: 28, floor: 1 },
  { id: 'demo-info', code: 'INFO', name: 'Salle informatique', description: 'Postes en libre accès hors des cours.', x: -20, y: 34, floor: 2 },
];
