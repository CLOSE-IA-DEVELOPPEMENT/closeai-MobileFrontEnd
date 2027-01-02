import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ArMode } from '../../models/ar.types';
import { OVERLAY } from './ArOverlay';

const MODES: { key: ArMode; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'scan', icon: 'document-text-outline' },
  { key: 'code', icon: 'qr-code-outline' },
  { key: 'guide', icon: 'navigate-outline' },
  { key: 'model', icon: 'cube-outline' },
];

// Barre de choix du mode, en bas de l'écran.
export function ModeBar({ mode, onChange }: { mode: ArMode; onChange: (mode: ArMode) => void }) {
  const t = useStrings();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom + 8 }]} accessibilityRole="tablist">
      {MODES.map(({ key, icon }) => {
        const on = mode === key;
        return (
          <Pressable
            key={key}
            onPress={() => onChange(key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t.ar.modes[key]}
            style={[styles.item, on && styles.itemOn]}
          >
            <Ionicons name={icon} size={22} color={on ? '#1A1014' : OVERLAY.text} />
            <AppText variant="caption" style={[styles.label, on && styles.labelOn]} numberOfLines={1}>
              {t.ar.modes[key]}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', gap: 6, paddingHorizontal: spacing.md, paddingTop: 10, backgroundColor: OVERLAY.panelSolid },
  item: { flex: 1, minHeight: 56, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', gap: 2 },
  itemOn: { backgroundColor: OVERLAY.accent },
  label: { color: OVERLAY.muted, fontSize: 11 },
  labelOn: { color: '#1A1014', fontWeight: '700' },
});
