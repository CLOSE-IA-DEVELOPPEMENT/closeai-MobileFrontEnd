import { useNotifications } from '@/features/notifications';
import { ConnectionBadge } from '@/features/connection';
import { useDrawer } from '@/features/menu';
import { toneFor } from '@/features/spaces';
import { useStrings } from '@/i18n';
import { routes } from '@/shared/navigation/routes';
import { AppText, Screen } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useHomeViewModel } from '../../viewmodels/useHomeViewModel';
import { HomeHeader } from '../components/HomeHeader';
import { RecentConversationRow } from '../components/RecentConversationRow';
import { RecentRow } from '../components/RecentRow';
import { SearchBar } from '../components/SearchBar';
import { StatCard } from '../components/StatCard';

// Accueil : qui je suis (rôle, groupe), l'action principale (poser une question),
// puis de quoi reprendre : mes dernières discussions et mes espaces.
export function HomeScreen() {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const unread = useNotifications().unreadCount;
  const { open: openMenu } = useDrawer();
  const vm = useHomeViewModel();

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <HomeHeader
        initials={vm.initials}
        photo={vm.photo}
        connection={vm.connection}
        onMenu={openMenu}
        onCamera={() => router.push(routes.assistanceAR)}
        onNotifications={() => router.push(routes.notifications)}
        unreadNotifications={unread}
        onProfile={() => router.push(routes.profile)}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={vm.refreshing}
            onRefresh={() => void vm.refresh()}
            tintColor={colors.primaryText}
            colors={[colors.primaryText]}
          />
        }
      >
        <View style={styles.chips}>
          {vm.roleLabel ? (
            <View style={styles.chip}>
              <Ionicons name="school-outline" size={14} color={colors.primaryText} />
              <AppText variant="caption" style={styles.chipText}>
                {vm.roleLabel}
              </AppText>
            </View>
          ) : null}
          {vm.groupLabel ? (
            <View style={styles.chip}>
              <Ionicons name="people-outline" size={14} color={colors.primaryText} />
              <AppText variant="caption" style={styles.chipText} numberOfLines={1}>
                {vm.groupLabel}
              </AppText>
            </View>
          ) : null}
          {/* L'état de la connexion n'est signalé que s'il y a un problème : le point de l'avatar suffit sinon. */}
          {vm.connection !== 'stable' ? <ConnectionBadge status={vm.connection} /> : null}
        </View>

        <View style={styles.greeting}>
          <AppText variant="title" style={styles.greetingTitle} accessibilityRole="header">
            {vm.displayName ? t.home.greeting(vm.displayName) : t.home.greetingAnonymous}
          </AppText>
          <AppText variant="body" style={styles.left}>
            {t.home.ready}
          </AppText>
        </View>

        <Pressable
          onPress={() => router.push(routes.newConversation)}
          accessibilityRole="button"
          accessibilityLabel={t.home.ask}
          style={({ pressed }) => [styles.ask, pressed && styles.askPressed]}
        >
          <Ionicons name="sparkles-outline" size={20} color={colors.onAccent} />
          <AppText variant="button" style={styles.askText}>
            {t.home.ask}
          </AppText>
        </Pressable>

        <SearchBar onPress={() => router.push(routes.search)} />

        <View style={styles.stats}>
          <StatCard
            icon="document-text-outline"
            value={vm.stats.documents}
            label={t.home.documents}
            onPress={() => router.push(routes.spaces)}
          />
          <StatCard
            icon="chatbubbles-outline"
            value={vm.stats.discussions}
            label={t.home.discussions}
            onPress={() => router.push(routes.conversations)}
          />
          <StatCard
            icon="cloud-done-outline"
            iconColor={colors.success}
            value={vm.stats.offline}
            label={t.home.offline}
            onPress={() => router.push(routes.offlineSync)}
          />
        </View>

        {vm.recentConversations.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionRow}>
              <AppText variant="caption" style={styles.sectionTitle}>
                {t.home.recentDiscussions}
              </AppText>
              <Pressable onPress={() => router.push(routes.conversations)} hitSlop={8} accessibilityRole="link">
                <AppText variant="link">{t.home.seeAll}</AppText>
              </Pressable>
            </View>
            {vm.recentConversations.map((conversation) => (
              <RecentConversationRow
                key={conversation.id}
                conversation={conversation}
                onPress={() => router.push(routes.conversation(conversation.id, conversation.spaceId ?? undefined))}
              />
            ))}
          </View>
        ) : null}

        {vm.recentSpaces.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionRow}>
              <AppText variant="caption" style={styles.sectionTitle}>
                {t.home.recent}
              </AppText>
              <Pressable onPress={() => router.push(routes.spaces)} hitSlop={8} accessibilityRole="link">
                <AppText variant="link">{t.home.seeAll}</AppText>
              </Pressable>
            </View>
            {vm.recentSpaces.map((space, index) => (
              <RecentRow
                key={space.id}
                space={space}
                tone={toneFor(index)}
                onPress={() => router.push(routes.spaceDetail(space.id))}
              />
            ))}
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg - 4 },
  chips: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.peach,
    maxWidth: '100%',
  },
  chipText: { color: colors.primaryText, fontWeight: '600', flexShrink: 1 },
  greeting: { gap: 4 },
  greetingTitle: { textAlign: 'left', fontSize: 24 },
  left: { textAlign: 'left' },
  section: { gap: spacing.sm + 4 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontWeight: '600', color: colors.textPrimary },
  stats: { flexDirection: 'row', gap: spacing.sm + 4 },
  ask: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    shadowColor: colors.accent,
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  askPressed: { opacity: 0.9 },
  askText: { color: colors.onAccent, fontWeight: '700' },
});
