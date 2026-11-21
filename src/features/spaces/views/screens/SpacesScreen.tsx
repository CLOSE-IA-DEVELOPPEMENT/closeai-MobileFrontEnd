import { useAuth } from '@/features/auth';
import { fr } from '@/i18n';
import { AppText, Screen } from '@/shared/ui';
import { colors, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { FloatingButton } from '../components/FloatingButton';
import { CreateSpaceModal } from '../components/CreateSpaceModal';
import { EmptyState } from '../components/EmptyState';
import { SpaceCard } from '../components/SpaceCard';
import { toneFor } from '../../utils/folderTone';
import { useSpacesViewModel } from '../../viewmodels/useSpacesViewModel';

// Écran 3 : liste des espaces.
export function SpacesScreen() {
  const router = useRouter();
  const { signOut } = useAuth();
  const { spaces, loading, error, createSpace } = useSpacesViewModel();
  const [creating, setCreating] = useState(false);

  const confirmSignOut = () => {
    Alert.alert(fr.spaces.signOutTitle, fr.spaces.signOutMessage, [
      { text: fr.spaces.cancel, style: 'cancel' },
      { text: fr.spaces.signOutAction, style: 'destructive', onPress: signOut },
    ]);
  };

  return (
    <Screen background="shapes">
      <View style={styles.header}>
        <Pressable
          onPress={confirmSignOut}
          accessibilityRole="button"
          accessibilityLabel={fr.spaces.menu}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <Ionicons name="menu" size={22} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.titleBlock}>
          <AppText variant="title" style={styles.title}>
            {fr.spaces.title}
          </AppText>
          <AppText variant="caption">{fr.spaces.subtitle(spaces.length)}</AppText>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator style={styles.loader} color={colors.primaryDark} />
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
              onPress={() => router.push({ pathname: '/spaces/[id]', params: { id: item.id } })}
            />
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      <FloatingButton
        label={fr.spaces.newSpace}
        icon="add"
        onPress={() => setCreating(true)}
      />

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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.textPrimary,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  titleBlock: { flex: 1, gap: 2 },
  title: { fontSize: 26 },
  pressed: { opacity: 0.8 },
  loader: { marginTop: spacing.xl },
  list: {
    paddingHorizontal: spacing.md,
    paddingBottom: 100, // laisse la place au bouton « Nouvel espace »
  },
  separator: { height: spacing.md },
});
