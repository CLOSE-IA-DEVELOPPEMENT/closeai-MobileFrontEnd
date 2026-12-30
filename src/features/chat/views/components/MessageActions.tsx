import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

type Props = {
  saved: boolean;
  speaking: boolean;
  onSpeak: () => void;
  onCopy: () => void;
  onSave: () => void;
  onShare: () => void;
  onReport: () => void;
};

// Écouter · Copier · Enregistrer · Partager · Signaler (sous une réponse terminée), sur une seule ligne.
export function MessageActions({ saved, speaking, onSpeak, onCopy, onSave, onShare, onReport }: Props) {
  const t = useStrings();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      <Action
        icon={speaking ? 'stop-circle-outline' : 'volume-high-outline'}
        label={speaking ? t.chat.actions.stopListening : t.chat.actions.listen}
        onPress={onSpeak}
        active={speaking}
      />
      <Action icon="copy-outline" label={t.chat.actions.copy} onPress={onCopy} />
      <Action
        icon={saved ? 'bookmark' : 'bookmark-outline'}
        label={saved ? t.chat.actions.saved : t.chat.actions.save}
        onPress={onSave}
        active={saved}
      />
      <Action icon="share-social-outline" label={t.chat.actions.share} onPress={onShare} />
      <Action icon="flag-outline" label={t.chat.actions.report} onPress={onReport} />
    </View>
  );
}

function Action({
  icon,
  label,
  onPress,
  active = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  active?: boolean;
}) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={16} color={active ? colors.accent : colors.textSecondary} />
      <AppText
        variant="caption"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        style={[styles.label, active && styles.labelActive]}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  // Une seule ligne : pas de retour à la ligne, la place se répartit entre les 5 actions.
  row: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    marginHorizontal: -spacing.sm,
  },
  action: {
    flexShrink: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 3,
  },
  pressed: { opacity: 0.6 },
  label: { flexShrink: 1, color: colors.textSecondary, fontWeight: '500', fontSize: 11 },
  labelActive: { color: colors.accent, fontWeight: '700' },
});
