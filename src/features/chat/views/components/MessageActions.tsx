import { fr } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

type Props = {
  saved: boolean;
  onCopy: () => void;
  onSave: () => void;
  onShare: () => void;
  onReport: () => void;
};

// Copier · Enregistrer · Partager · Signaler (sous une réponse terminée).
export function MessageActions({ saved, onCopy, onSave, onShare, onReport }: Props) {
  return (
    <View style={styles.row}>
      <Action icon="copy-outline" label={fr.chat.actions.copy} onPress={onCopy} />
      <Action
        icon={saved ? 'bookmark' : 'bookmark-outline'}
        label={saved ? fr.chat.actions.saved : fr.chat.actions.save}
        onPress={onSave}
        active={saved}
      />
      <Action icon="share-social-outline" label={fr.chat.actions.share} onPress={onShare} />
      <Action icon="flag-outline" label={fr.chat.actions.report} onPress={onReport} />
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
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={18} color={active ? colors.accent : colors.textSecondary} />
      <AppText variant="caption" style={[styles.label, active && styles.labelActive]}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing.xs, marginHorizontal: -spacing.xs },
  action: {
    minHeight: 44,
    minWidth: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
  },
  pressed: { opacity: 0.6 },
  label: { color: colors.textSecondary, fontWeight: '500', fontSize: 12 },
  labelActive: { color: colors.accent, fontWeight: '700' },
});
