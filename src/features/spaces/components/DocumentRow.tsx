import { AppText, Card } from '@/shared/ui';
import { colors, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { IMAGE_EXTENSIONS } from '../constants';
import type { FolderTone, SpaceDocument } from '../types';
import { formatDocumentDate, formatFileSize } from '../utils/format';
import { DocumentStatusBadge } from './DocumentStatusBadge';

type Props = { document: SpaceDocument; tone: FolderTone };

export function DocumentRow({ document, tone }: Props) {
  const palette = colors.folder[tone];
  const isImage = IMAGE_EXTENSIONS.includes(document.extension);

  return (
    <Card style={styles.card}>
      <View style={[styles.tile, { backgroundColor: palette.tile }]}>
        <Ionicons
          name={isImage ? 'image-outline' : 'document-text-outline'}
          size={22}
          color={palette.icon}
        />
      </View>

      <View style={styles.info}>
        <AppText style={styles.name} numberOfLines={1} ellipsizeMode="middle">
          {document.name}
        </AppText>
        <AppText variant="caption" style={styles.meta}>
          {formatFileSize(document.size)} · {formatDocumentDate(document.createdAt)}
        </AppText>
        <DocumentStatusBadge status={document.status} />
      </View>

      <Ionicons name="ellipsis-vertical" size={18} color={colors.textMuted} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
  },
  tile: {
    width: 48,
    height: 56,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, gap: 4 },
  name: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  meta: { fontSize: 12, color: colors.textSecondary },
});
