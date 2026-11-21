import { fr } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import type { DocumentItem } from '../../models/document.type';
import { formatDate, formatFileSize } from '../../utils/format';
import { StatusBadge } from './StatusBadge';

export function DocumentRow({ item }: { item: DocumentItem }) {
  const isImage = item.mimeType.startsWith('image/');
  const statusLabel = fr.documents.status[item.status];

  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${item.name}, ${fr.documents.statusLabel} : ${statusLabel}`}
    >
      <View style={styles.icon}>
        <Ionicons
          name={isImage ? 'image-outline' : 'document-text-outline'}
          size={22}
          color={colors.primaryDark}
        />
      </View>
      <View style={styles.texts}>
        <AppText variant="button" numberOfLines={1} ellipsizeMode="middle">
          {item.name}
        </AppText>
        <AppText variant="caption">
          {formatFileSize(item.sizeBytes)} · {formatDate(item.createdAt)}
        </AppText>
        <StatusBadge status={item.status} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: spacing.xs },
});