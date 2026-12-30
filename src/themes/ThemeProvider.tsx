import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AccessibilityInfo, AppState, useColorScheme } from 'react-native';
import {
  DEFAULT_APPEARANCE,
  FONT_SCALE,
  isDarkAt,
  msUntilNextSwitch,
  saveAppearance,
  type Appearance,
} from './appearance';
import { buildColors, type ThemeColors } from './color';

type ThemeContextValue = {
  colors: ThemeColors;
  isDark: boolean;
  appearance: Appearance;
  fontScale: number;
  reduceMotion: boolean;
  setAppearance: (changes: Partial<Appearance>) => void;
};

const defaultValue: ThemeContextValue = {
  colors: buildColors(),
  isDark: false,
  appearance: DEFAULT_APPEARANCE,
  fontScale: 1,
  reduceMotion: false,
  setAppearance: () => {},
};

const ThemeContext = createContext<ThemeContextValue>(defaultValue);

export function ThemeProvider({ initial, children }: { initial: Appearance; children: ReactNode }) {
  const [appearance, setAppearanceState] = useState<Appearance>(initial);
  const system = useColorScheme();
  const [now, setNow] = useState(() => new Date());
  const [systemReduceMotion, setSystemReduceMotion] = useState(false);

  // Thème programmé : on se réveille juste à l'heure du changement (et au retour au premier plan).
  const { mode, darkFrom, darkTo } = appearance;
  useEffect(() => {
    if (mode !== 'scheduled') return;
    const delay = Math.min(msUntilNextSwitch(new Date(), darkFrom, darkTo) + 300, 3_600_000);
    const timer = setTimeout(() => setNow(new Date()), delay);
    return () => clearTimeout(timer);
  }, [mode, darkFrom, darkTo, now]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(new Date());
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => active && setSystemReduceMotion(value))
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemReduceMotion);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  const isDark =
    mode === 'dark'
      ? true
      : mode === 'light'
        ? false
        : mode === 'auto'
          ? system === 'dark'
          : isDarkAt(now, darkFrom, darkTo);

  const colors = useMemo(
    () => buildColors({ dark: isDark, accent: appearance.accent, highContrast: appearance.highContrast }),
    [isDark, appearance.accent, appearance.highContrast],
  );

  const setAppearance = useCallback((changes: Partial<Appearance>) => {
    setAppearanceState((current) => {
      const next = { ...current, ...changes };
      void saveAppearance(next);
      return next;
    });
    setNow(new Date());
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      colors,
      isDark,
      appearance,
      fontScale: FONT_SCALE[appearance.textSize],
      reduceMotion: appearance.reduceMotion || systemReduceMotion,
      setAppearance,
    }),
    [colors, isDark, appearance, systemReduceMotion, setAppearance],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

export function useColors(): ThemeColors {
  return useContext(ThemeContext).colors;
}

// Styles qui dépendent des couleurs : recalculés seulement quand le thème change.
export function useThemedStyles<T>(make: (colors: ThemeColors) => T): T {
  const colors = useContext(ThemeContext).colors;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => make(colors), [colors]);
}

export function useReduceMotion(): boolean {
  return useContext(ThemeContext).reduceMotion;
}
