export const fr = {
  brand: {
    name: 'Close',
    accent: 'IA',
    tagline: 'Votre savoir, à portée de main',
  },
  login: {
    title: 'Bienvenue\u00A0!',
    subtitle:
      'Connectez-vous avec votre compte Google d’établissement pour accéder à votre espace.',
    googleButton: 'Se connecter avec Google',
    noAccount: 'Vous n’avez pas de compte\u00A0?',
    contactSchool: 'Contactez votre établissement',
    contactTitle: 'Besoin d’un accès\u00A0?',
    contactMessage:
      'Contactez l’administration de votre établissement : elle créera votre compte et le rattachera à votre école.',
  },
  spaces: {
    title: 'Mes espaces',
    subtitle: (count: number) =>
      count === 0
        ? 'Aucun espace pour le moment'
        : count === 1
          ? '1 espace disponible'
          : `${count} espaces disponibles`,
    newSpace: 'Nouvel espace',
    menu: 'Menu',
    signOutTitle: 'Se déconnecter',
    signOutMessage: 'Voulez-vous vraiment vous déconnecter\u00A0?',
    signOutAction: 'Se déconnecter',
    cancel: 'Annuler',
    documentsCount: (count: number) => (count === 1 ? '1 document' : `${count} documents`),
    processing: (count: number) => `${count} en traitement`,
    processingBanner: (count: number) =>
      count === 1
        ? '1 document en cours de traitement'
        : `${count} documents en cours de traitement`,
    emptyTitle: 'Aucun espace',
    emptyMessage: 'Créez votre premier espace pour y regrouper vos documents.',
    notFound: 'Cet espace n’existe plus.',
    loadError: 'Impossible de charger vos données. Réessayez.',
    saveError: 'Impossible d’enregistrer. Réessayez.',
    language: {
      fr: 'Français',
      en: 'Anglais',
    },
    visibility: {
      school: 'École',
      private: 'Privé',
    },
    create: {
      title: 'Nouvel espace',
      name: 'Nom',
      namePlaceholder: 'Ex. Mathématiques 4ème année',
      nameRequired: 'Donnez un nom à cet espace.',
      description: 'Description',
      descriptionPlaceholder: 'Décrivez le contenu de l’espace (facultatif)',
      language: 'Langue',
      visibility: 'Confidentialité',
      visibilityHint: {
        school: 'Partagé avec les membres de votre établissement.',
        private: 'Visible uniquement par vous.',
      },
      submit: 'Créer l’espace',
    },
    detail: {
      importAction: 'Importer',
      back: 'Retour aux espaces',
      emptyTitle: 'Aucun document',
      emptyMessage: 'Importez vos cours, règlements ou exercices pour commencer.',
      importError: 'Impossible d’importer ces documents. Réessayez.',
    },
    status: {
      pending: 'En attente',
      indexing: 'Indexation',
      ocr: 'Reconnaissance du texte',
      available: 'Disponible',
      error: 'Erreur de traitement',
    },
  },
} as const;
