import { useStrings } from '@/i18n';
import { AppText, Card, Screen, ScreenHeader } from '@/shared/ui';
import { colors, radius, spacing, statusColors } from '@/themes';
import { Image } from 'expo-image';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import type { Intervention } from '../../models/assistance.type';
import { formatDateTime } from '../../utils/formatDateTime';
import { useInterventionsViewModel } from '../../viewmodels/useInterventionsViewModel';
import { PanelButton } from '../components/PanelButton';

export function InterventionsScreen() {
  const t = useStrings();
  const { items, isLoading, error, loadMore, goBack } = useInterventionsViewModel();

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <ScreenHeader title={t.assistance.history.title} onBack={goBack} backLabel={t.assistance.back} align="center" compact />
      {isLoading ? (
        <ActivityIndicator style={styles.loader} color={colors.primary} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          onEndReached={() => {
            if (!error) void loadMore();
          }}
          renderItem={({ item }) => <InterventionCard intervention={item} />}
          ListEmptyComponent={error ? undefined : <AppText style={styles.empty}>{t.assistance.history.empty}</AppText>}
          ListFooterComponent={
            error ? (
              <View style={styles.error}>
                <AppText>{t.assistance.notices[error]}</AppText>
                <View style={styles.row}>
                  <PanelButton tone="action" icon="refresh" label={t.spaces.retry} onPress={loadMore} />
                </View>
              </View>
            ) : undefined
          }
        />
      )}
    </Screen>
  );
}

function InterventionCard({ intervention }: { intervention: Intervention }) {
  const t = useStrings();
  const done = intervention.completedAt !== null;
  const tone = done ? statusColors.success : statusColors.progress;
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <AppText style={styles.name} numberOfLines={1}>
          {intervention.equipmentName}
        </AppText>
        <View style={[styles.badge, { backgroundColor: tone.background }]}>
          <AppText style={[styles.badgeText, { color: tone.text }]}>
            {done ? t.assistance.history.done : t.assistance.history.open}
          </AppText>
        </View>
      </View>
      <AppText variant="caption">
        {[formatDateTime(intervention.completedAt ?? intervention.startedAt), intervention.userName].filter(Boolean).join(' · ')}
      </AppText>
      <AppText style={styles.text}>
        {t.assistance.history.steps(intervention.confirmedSteps.length)}
        {intervention.confirmedSteps.map((step) => `\n✓ ${step.title}`).join('')}
      </AppText>
      {intervention.note ? <AppText style={styles.text}>{intervention.note}</AppText> : null}
      {intervention.photos.length > 0 ? (
        <View style={styles.photos}>
          {intervention.photos.map((photo) => (
            <Image key={photo.id} source={{ uri: photo.url }} style={styles.photo} contentFit="cover" />
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: spacing.xl },
  list: { padding: spacing.md, gap: spacing.md },
  empty: { padding: spacing.xl },
  error: { alignItems: 'center', gap: spacing.md, padding: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  card: { gap: spacing.sm, padding: spacing.md },
  name: { flex: 1, fontSize: 16, fontWeight: '700', textAlign: 'left', color: colors.primary },
  badge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.pill },
  badgeText: { fontSize: 12, fontWeight: '600' },
  text: { textAlign: 'left', color: colors.textPrimary },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  photo: { width: 84, height: 112, borderRadius: radius.sm, backgroundColor: colors.peach },
});
