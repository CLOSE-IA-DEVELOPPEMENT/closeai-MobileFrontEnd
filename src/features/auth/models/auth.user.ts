// Utilisateur connecté, tel que connu par l'application.
export type AuthUser = {
  id: string;
  name: string | null;
  email: string;
  photo: string | null;
};
