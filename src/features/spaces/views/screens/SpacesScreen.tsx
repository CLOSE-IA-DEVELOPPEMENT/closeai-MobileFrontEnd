import { useConfirmSignOut } from '@/features/auth';
import { fr } from '@/i18n';
import { routes } from '@/shared/navigation/routes';
import { BottomTabBar, Screen, ScreenHeader } from '@/shared/ui';
import { colors, spacing } from '@/themes';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { toneFor } from '../../utils/folderTone';
import { useSpacesViewModel } from '../../viewmodels/useSpacesViewModel';
import { CreateSpaceModal } from '../components/CreateSpaceModal';
import { EmptyState } from '../components/EmptyState';
import { FloatingButton } from '../components/FloatingButton';
import { SpaceCard } from '../components/SpaceCard';

// Onglet « Espaces » : liste des espaces.
export function SpacesScreen() {
  const router = useRouter();
  const confirmSignOut = useConfirmSignOut();
  const { spaces, loading, error, createSpace } = useSpacesViewModel();
  const [creating, setCreating] = useState(false);

  return (
    <Screen edges={['left', 'right']}>
      <ScreenHeader
        title={fr.spaces.title}
        subtitle={fr.spaces.subtitle(spaces.length)}
        onMenu={confirmSignOut}
        menuLabel={fr.spaces.menu}
      />

      <View style={styles.body}>
        {loading ? (
          <ActivityIndicator style={styles.loader} color={colors.primary} />
        ) : error ? (
          <EmptyState icon="alert-circle-outline" title={fr.spaces.loadError} message="" />
        ) : spaces.length === 0 ? (
          <EmptyState
            icon="folder-open-outline"
            title={fr.spaces.emptyTitle}
            message={fr.spaces.emptyMessage}
          />
        ) : (
          <FlatList
            data={spaces}
            keyExtractor={(item) => item.id}
            renderItem={({ item, index }) => (
              <SpaceCard
                space={item}
                tone={toneFor(index)}
                onPress={() => router.push(routes.spaceDetail(item.id))}
              />
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      <FloatingButton label={fr.spaces.newSpace} icon="add" aboveTabBar onPress={() => setCreating(true)} />
      <BottomTabBar active="spaces" />

      <CreateSpaceModal
        visible={creating}
        onClose={() => setCreating(false)}
        onSubmit={async (input) => {
          await createSpace(input);
          setCreating(false);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  loader: { marginTop: spacing.xl },
  list: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: 100, // laisse la place au bouton « Nouvel espace »
  },
  separator: { height: spacing.md },
});
