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
    errors: {
      network:
        'Impossible de joindre le serveur. Vérifiez votre connexion internet puis réessayez.',
      account_not_found:
        'Ce compte Google n’est pas rattaché à une école. Contactez votre établissement pour qu’il crée votre accès.',
      account_suspended: 'Votre compte est suspendu. Contactez votre établissement.',
      domain_not_allowed:
        'Cette adresse n’est pas autorisée. Utilisez votre adresse email d’établissement.',
      session_expired: 'Votre session a expiré. Reconnectez-vous.',
      play_services: 'Google Play Services est indisponible ou obsolète sur cet appareil.',
      unknown: 'La connexion a échoué. Réessayez.',
    },
  },

  documents: {
    statusLabel: 'Statut',
    loading: 'Chargement des documents',
    empty: 'Aucun document dans cet espace.',
    emptyHint: 'Importez un PDF ou une image pour commencer.',
    retry: 'Réessayer',
    errors: {
      network: 'Impossible de joindre le serveur. Vérifiez votre connexion internet.',
      forbidden: 'Vous n’avez pas accès aux documents de cet espace.',
      unknown: 'Les documents n’ont pas pu être chargés. Réessayez.',
    },
    status: {
      pending: 'En attente',
      ocr: 'Reconnaissance du texte',
      segmenting: 'Découpage',
      indexing: 'Indexation',
      available: 'Disponible',
      error: 'Erreur de traitement',
    },
    importScreen: {
      title: 'Importer un document',
      space: 'Espace\u00A0:',
      back: 'Retour',
      prompt: 'Choisissez d’où provient votre document.',
      sources: {
        file: {
          title: 'Fichier',
          description: 'Un PDF ou une image enregistrés sur votre téléphone',
        },
        gallery: { title: 'Galerie', description: 'Une photo déjà enregistrée' },
        camera: { title: 'Appareil photo', description: 'Photographier un document' },
      },
      sourceSheetTitle: 'Choisir la source',
      cancel: 'Annuler',
      selectedTitle: 'Document sélectionné',
      validFormat: 'Format valide',
      chooseAnother: 'Choisir un autre fichier',
      send: 'Envoyer le document',
      sending: 'Envoi en cours…',
      cancelSend: 'Annuler l’envoi',
      formats: 'Formats acceptés\u00A0: PDF, JPEG, PNG.',
      maxSize: 'Taille maximale\u00A0: {size} Mo par fichier.',
      note: 'Après l’envoi, le document est analysé par le serveur. Son statut apparaît dans la liste\u00A0: en attente, reconnaissance du texte, découpage, indexation, disponible.',
      openSettings: 'Ouvrir les réglages',
      leaveTitle: 'Interrompre l’envoi\u00A0?',
      leaveMessage:
        'Le document n’a pas encore été envoyé en entier. Si vous quittez cet écran, l’envoi sera interrompu.',
      stay: 'Continuer l’envoi',
      leave: 'Quitter',
      errors: {
        file_too_large: 'Ce fichier est trop volumineux. La taille maximale est de {size} Mo.',
        unsupported_format:
          'Ce format n’est pas accepté. Choisissez un PDF, un JPEG ou un PNG.',
        duplicate: 'Ce document existe déjà dans cet espace.',
        network: 'Envoi impossible. Vérifiez votre connexion internet puis réessayez.',
        forbidden: 'Vous n’avez pas le droit d’ajouter des documents dans cet espace.',
        camera_denied:
          'L’accès à l’appareil photo a été refusé. Vous pouvez l’activer dans les réglages de votre téléphone.',
        unknown: 'L’envoi a échoué. Réessayez.',
      },
    },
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
      ocr: 'Reconnaissance du texte',
      segmenting: 'Découpage',
      indexing: 'Indexation',
      available: 'Disponible',
      error: 'Erreur de traitement',
    },
  },
} as const;