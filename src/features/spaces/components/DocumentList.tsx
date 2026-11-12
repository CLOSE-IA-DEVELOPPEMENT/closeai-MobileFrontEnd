import { fr } from '@/i18n';
import { spacing } from '@/themes';
import { FlatList, StyleSheet, View } from 'react-native';
import { toneFor } from '../constants';
import type { SpaceDocument } from '../types';
import { DocumentRow } from './DocumentRow';
import { EmptyState } from './EmptyState';

type Props = { documents: SpaceDocument[] };

export function DocumentList({ documents }: Props) {
  if (documents.length === 0) {
    return (
      <EmptyState
        icon="cloud-upload-outline"
        title={fr.spaces.detail.emptyTitle}
        message={fr.spaces.detail.emptyMessage}
      />
    );
  }

  return (
    <FlatList
      data={documents}
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) => <DocumentRow document={item} tone={toneFor(index)} />}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.md,
    paddingBottom: 100, // laisse la place au bouton « Importer »
  },
  separator: { height: spacing.sm + 4 },
});
