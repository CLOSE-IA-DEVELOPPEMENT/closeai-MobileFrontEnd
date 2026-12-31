// Palette Close IA (charte graphique v1.0).
// Bordeaux = structure et sélection · Orange = action · Jaune = preuve · Crème = respiration.
export const palette = {
  bordeaux: '#6A0D1A',
  orange: '#F57C00',
  jaune: '#FBC02D',
  creme: '#FFF8E1',
  peche: '#FFE0B2',
  brun: '#8D6E63',
  // Teintes dérivées (lisibilité et surfaces)
  bordeauxFonce: '#4E0A14',
  encre: '#2B1115',
  brunFonce: '#6D4C41',
  orangeBrule: '#B85000',
  blancChaud: '#FFFDF8',
  sable: '#F3E2C4',
  // Texte posé sur un aplat orange ou jaune : jamais de blanc sur l'orange.
  surOrange: '#3A0A12',
  jauneClair: '#FDE08A',
} as const;

// Couleurs d'accent proposées dans Paramètres. L'accent remplace le bordeaux
// (bandes, boutons principaux, éléments sélectionnés).
export type AccentKey = 'bordeaux' | 'orange' | 'brun' | 'vert' | 'violet';
export const ACCENT_KEYS: AccentKey[] = ['bordeaux', 'orange', 'brun', 'vert', 'violet'];

type AccentSpec = {
  light: string; // aplat en thème clair
  lightPressed: string;
  dark: string; // aplat en thème sombre (un peu plus clair pour rester lisible)
  darkPressed: string;
  band: string; // bande d'en-tête en thème sombre
  darkText: string; // texte ou icône de cette couleur posé sur fond sombre
};

export const ACCENTS: Record<AccentKey, AccentSpec> = {
  bordeaux: { light: '#6A0D1A', lightPressed: '#4E0A14', dark: '#8E1B2E', darkPressed: '#A3243A', band: '#5A0F1D', darkText: '#F3B3BE' },
  orange: { light: '#B85000', lightPressed: '#8F3E00', dark: '#C85F0A', darkPressed: '#DB7216', band: '#8F3E00', darkText: '#FFC48A' },
  brun: { light: '#6D4C41', lightPressed: '#4E342E', dark: '#80594C', darkPressed: '#936756', band: '#523830', darkText: '#E2C9BF' },
  vert: { light: '#1B5E20', lightPressed: '#124416', dark: '#2E7D32', darkPressed: '#3A9440', band: '#174A1B', darkText: '#A9DBAB' },
  violet: { light: '#7B2D7B', lightPressed: '#5C215C', dark: '#9B3F9B', darkPressed: '#B050B0', band: '#5E2160', darkText: '#E7B5E7' },
};

export type ColorOptions = { dark?: boolean; accent?: AccentKey; highContrast?: boolean };

// Toutes les couleurs de l'application pour un thème donné.
export function buildColors({ dark = false, accent = 'bordeaux', highContrast = false }: ColorOptions = {}) {
  const a = ACCENTS[accent];

  const base = dark
    ? {
        background: '#140B0E',
        backgroundLight: '#1B0F13',
        surface: '#22151A',
        surfaceTint: '#1A0F12',
        primary: a.dark,
        primaryDark: a.dark,
        primaryPressed: a.darkPressed,
        primaryText: a.darkText,
        band: a.band,
        accent: '#FF8F1F',
        onAccent: '#2A0A10',
        link: '#FFB454',
        proof: palette.jaune,
        proofSoft: '#4A3A10',
        peach: '#3B2418',
        iconInactive: '#B89E97',
        textPrimary: '#F6ECE8',
        textSecondary: '#D2BDB6',
        textMuted: '#A99088',
        border: '#3B282D',
        borderStrong: '#52363D',
        overlay: 'rgba(0, 0, 0, 0.62)',
        success: '#7AD38A',
        successSurface: '#16301B',
        info: '#FFC27A',
        infoSurface: '#3B2418',
        neutralSurface: '#2E2024',
        neutral: '#D2BDB6',
        danger: '#FF8F86',
        dangerSurface: '#3C1B1B',
        dangerBorder: '#5F2B2A',
        dangerFill: '#C2362D',
        folderBordeaux: a.dark,
        shapeBordeaux: a.band,
        shapeOrange: '#B85A06',
        shapeJaune: '#A98420',
        shapePeche: '#3B2418',
        shapeJauneSoft: '#3A2F12',
        connectionStable: '#66BB6A',
        connectionUnstable: '#FFCA4A',
        connectionOffline: '#FF8F86',
      }
    : {
        background: palette.creme,
        backgroundLight: palette.blancChaud,
        surface: palette.blancChaud,
        surfaceTint: palette.creme,
        primary: a.light,
        primaryDark: a.light,
        primaryPressed: a.lightPressed,
        primaryText: a.light,
        band: a.light,
        accent: palette.orange,
        onAccent: palette.surOrange,
        link: palette.orangeBrule,
        proof: palette.jaune,
        proofSoft: palette.jauneClair,
        peach: palette.peche,
        iconInactive: palette.brun,
        textPrimary: palette.encre,
        textSecondary: palette.brunFonce,
        textMuted: palette.brunFonce,
        border: palette.sable,
        borderStrong: '#E8D3B0',
        overlay: 'rgba(58, 10, 18, 0.40)',
        success: '#1B5E20',
        successSurface: '#E3F4E1',
        info: '#8A4B00',
        infoSurface: palette.peche,
        neutralSurface: '#F3E9E0',
        neutral: palette.brunFonce,
        danger: '#B3261E',
        dangerSurface: '#FDE7E4',
        dangerBorder: '#F5C6C2',
        dangerFill: '#B3261E',
        folderBordeaux: a.light,
        shapeBordeaux: a.light,
        shapeOrange: palette.orange,
        shapeJaune: palette.jaune,
        shapePeche: palette.peche,
        shapeJauneSoft: '#FFF3C4',
        connectionStable: '#2E7D32',
        connectionUnstable: '#F9A825',
        connectionOffline: '#B3261E',
      };

  // Contraste élevé : textes plus francs, bordures visibles, couleurs plus sombres (ou plus claires).
  const strong = highContrast
    ? dark
      ? {
          textSecondary: '#FFFFFF',
          textMuted: '#F0E4E0',
          border: '#8A6A72',
          borderStrong: '#B79AA2',
          iconInactive: '#E6D2CC',
          link: '#FFD08A',
        }
      : {
          textPrimary: '#15070A',
          textSecondary: '#2B1115',
          textMuted: '#3E2A22',
          border: '#8D6E63',
          borderStrong: '#6D4C41',
          iconInactive: '#4E342E',
          link: '#7A3A00',
          info: '#6B3A00',
        }
    : {};

  const c = { ...base, ...strong };

  return {
    background: c.background,
    backgroundLight: c.backgroundLight,
    surface: c.surface,
    surfaceTint: c.surfaceTint,
    white: '#FFFFFF',
    primary: c.primary,
    primaryDark: c.primaryDark,
    primaryPressed: c.primaryPressed,
    // Texte ou icône « de la couleur principale » posé sur le fond (bordeaux en clair, rose pâle en sombre).
    primaryText: c.primaryText,
    // Fond des bandes d'en-tête et des vagues.
    band: c.band,
    // Texte posé sur une bande ou sur un aplat de la couleur principale.
    onPrimary: '#FFFFFF',
    onBand: '#FFFFFF',
    onBandMuted: palette.peche,
    accent: c.accent,
    onAccent: c.onAccent,
    link: c.link,
    proof: c.proof,
    proofSoft: c.proofSoft,
    peach: c.peach,
    iconInactive: c.iconInactive,
    textPrimary: c.textPrimary,
    textSecondary: c.textSecondary,
    textMuted: c.textMuted,
    border: c.border,
    borderStrong: c.borderStrong,
    glow: c.accent,
    overlay: c.overlay,

    // Statuts : toujours avec une icône ou un mot, jamais la couleur seule.
    success: c.success,
    successSurface: c.successSurface,
    info: c.info,
    infoSurface: c.infoSurface,
    neutralSurface: c.neutralSurface,
    neutral: c.neutral,
    danger: c.danger,
    dangerSurface: c.dangerSurface,
    dangerBorder: c.dangerBorder,
    dangerFill: c.dangerFill,

    status: {
      neutral: { text: c.neutral, background: c.neutralSurface },
      progress: { text: c.info, background: c.infoSurface },
      success: { text: c.success, background: c.successSurface },
      danger: { text: c.danger, background: c.dangerSurface },
    },
    connection: {
      stable: c.connectionStable,
      unstable: c.connectionUnstable,
      offline: c.connectionOffline,
    },

    // Tuiles des espaces et des documents, en alternance.
    folder: {
      bordeaux: { tile: c.folderBordeaux, icon: '#FFFFFF' },
      orange: { tile: palette.orange, icon: palette.surOrange },
      jaune: { tile: palette.jaune, icon: palette.surOrange },
      brun: { tile: palette.brun, icon: '#FFFFFF' },
    },

    // Formes décoratives (vagues) : démarrage, connexion, présentation, états vides.
    shapes: {
      bordeaux: c.shapeBordeaux,
      orange: c.shapeOrange,
      jaune: c.shapeJaune,
      peche: c.shapePeche,
      jauneSoft: c.shapeJauneSoft,
    },
  };
}

export type ThemeColors = ReturnType<typeof buildColors>;

// Thème clair par défaut : utilisé avant le chargement des préférences.
export const colors: ThemeColors = buildColors();
