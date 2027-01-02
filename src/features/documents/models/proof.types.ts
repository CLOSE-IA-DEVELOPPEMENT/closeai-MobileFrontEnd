// Page du document avec le passage cité entouré (image fabriquée par le serveur).
export type ProofImage = {
  uri: string;
  // Nombre de zones entourées : 0 = passage non retrouvé dans la page.
  count: number;
  page: number;
  pageCount: number;
  // Hauteur (0 à 1) du premier passage entouré, pour y faire défiler la page.
  focusY: number;
};

export type ProofRequest = {
  documentId: string;
  spaceId: string;
  kind: 'pdf' | 'image';
  version: string | null;
  page: number | null;
  excerpt: string;
};
