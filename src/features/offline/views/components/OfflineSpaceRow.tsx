import { toneFor } from '@/features/spaces/utils/folderTone';
import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Switch, View } from 'react-native';
import type { OfflineSpaceInfo } from '../../models/offline.types';
import { formatBytes } from '../../utils/format';

type Props = { space: OfflineSpaceInfo; onToggle: (offline: boolean) => void; last?: boolean };

// Un espace de la liste « Espaces disponibles hors ligne » : on choisit de le garder (ou non) sur le téléphone.
export function OfflineSpaceRow({ space, onToggle, last = false }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const palette = colors.folder[toneFor(space.tone)];
  return (
    <View style={[styles.row, !last && styles.separator]}>
      <View style={[styles.tile, { backgroundColor: palette.tile }]}>
        <Ionicons name="folder-outline" size={20} color={palette.icon} />
      </View>
      <View style={styles.info}>
        <AppText numberOfLines={1} style={styles.name}>
          {space.name}
        </AppText>
        <AppText variant="caption" style={styles.line}>
          {t.offline.spaceLine(space.documentCount, formatBytes(space.bytes))}
        </AppText>
      </View>
      <Switch
        value={space.offline}
        onValueChange={onToggle}
        trackColor={{ false: colors.peach, true: colors.primary }}
        thumbColor={colors.white}
        accessibilityLabel={t.offline.spaceToggle(space.name)}
      />
    </View>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 12 },
  separator: { borderBottomWidth: 1, borderBottomColor: colors.border },
  tile: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: 1 },
  name: { textAlign: 'left', fontSize: 15, fontWeight: '600', color: colors.primaryPressed },
  line: { textAlign: 'left', color: colors.textSecondary, fontSize: 12 },
});
