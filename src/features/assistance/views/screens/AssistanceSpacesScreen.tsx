import { SpaceCard, toneFor, useSpacesViewModel } from '@/features/spaces';
import { useStrings } from '@/i18n';
import { routes } from '@/shared/navigation/routes';
import { AppText, RoundButton, Screen, ScreenHeader } from '@/shared/ui';
import { colors, spacing } from '@/themes';
import { useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { PanelButton } from '../components/PanelButton';

// Première étape : choisir l'espace documentaire dont les documents serviront de preuve.
export function AssistanceSpacesScreen() {
  const t = useStrings();
  const router = useRouter();
  const { spaces, isLoading, error, retry } = useSpacesViewModel();

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <ScreenHeader
        title={t.assistance.title}
        subtitle={t.assistance.chooseSpace}
        onBack={() => (router.canGoBack() ? router.back() : router.replace(routes.home))}
        backLabel={t.assistance.back}
        right={
          <RoundButton
            icon="time-outline"
            label={t.assistance.history.title}
            onPress={() => router.push(routes.assistanceHistory)}
          />
        }
      />
      {isLoading ? (
        <ActivityIndicator style={styles.loader} color={colors.primary} />
      ) : (
        <FlatList
          data={spaces}
          keyExtractor={(space) => space.id}
          contentContainerStyle={styles.list}
          renderItem={({ item, index }) => (
            <SpaceCard space={item} tone={toneFor(index)} onPress={() => router.push(routes.assistance(item.id))} />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <AppText>{error ? t.spaces.errors[error] : t.spaces.emptyMessage}</AppText>
              {error ? (
                <View style={styles.row}>
                  <PanelButton tone="action" icon="refresh" label={t.spaces.retry} onPress={retry} />
                </View>
              ) : null}
            </View>
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: spacing.xl },
  list: { padding: spacing.md, gap: spacing.md },
  empty: { alignItems: 'center', gap: spacing.md, padding: spacing.xl },
  row: { flexDirection: 'row' },
});
