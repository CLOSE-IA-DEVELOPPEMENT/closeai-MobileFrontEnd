// Rôles prévus par le cahier des charges (§4.7).
export type UserRole = 'platform_admin' | 'school_admin' | 'staff' | 'student' | 'guest';

// Utilisateur connecté, tel que connu par l'application.
export type AuthUser = {
  id: string;
  name: string | null;
  email: string;
  photo: string | null;
  // Renseigné par le backend après la connexion (rôle dans l'école de l'utilisateur).
  role?: UserRole | null;
  schoolId?: string | null;
  schoolName?: string | null;
};
