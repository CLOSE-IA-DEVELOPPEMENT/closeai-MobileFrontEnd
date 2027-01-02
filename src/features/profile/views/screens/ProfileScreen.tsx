import { useDrawer } from '@/features/menu';
import { useStrings } from '@/i18n';
import { AppText, Card, GroupTags, Screen, ScreenHeader } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { GoogleLogo } from '@/features/auth/views/components/GoogleLogo';
import { useProfileViewModel } from '../../viewmodels/useProfileViewModel';

// « Profil » : identité, compte Google, école, appareil et déconnexion.
export function ProfileScreen() {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const { open: openMenu } = useDrawer();
  const vm = useProfileViewModel();

  return (
    <Screen edges={['left', 'right']}>
      <ScreenHeader title={t.profile.title} onMenu={openMenu} menuLabel={t.profile.menu}>
        <View style={styles.bandSpacer} />
      </ScreenHeader>

      <View style={styles.identity}>
        <View style={styles.avatar} accessible accessibilityRole="image" accessibilityLabel={vm.name}>
          {vm.photo ? (
            <Image source={{ uri: vm.photo }} style={styles.photo} contentFit="cover" />
          ) : (
            <AppText style={styles.initials}>{vm.initials}</AppText>
          )}
        </View>
        <AppText variant="title" style={styles.name} numberOfLines={2}>
          {vm.name}
        </AppText>
        <AppText variant="caption" style={styles.email}>
          {vm.email}
        </AppText>
        {vm.role ? (
          <View style={styles.roleChip}>
            <AppText variant="caption" style={styles.roleText}>
              {vm.role}
            </AppText>
          </View>
        ) : null}
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Section title={t.profile.account}>
          <Card style={styles.card}>
            <View style={styles.row}>
              <View style={styles.googleBadge}>
                <GoogleLogo size={20} />
              </View>
              <View style={styles.rowText}>
                <AppText style={styles.rowTitle}>{t.profile.connectedWith}</AppText>
                <AppText variant="caption" style={styles.rowSub} numberOfLines={1}>
                  {vm.email}
                </AppText>
              </View>
            </View>
            <View style={styles.divider} />
            <View style={styles.splitRow}>
              <AppText variant="caption" style={styles.rowSub}>
                {t.profile.lastLogin}
              </AppText>
              <AppText variant="caption" style={styles.strong}>
                {vm.lastLogin}
              </AppText>
            </View>
          </Card>
        </Section>

        <Section title={t.profile.schools}>
          <Card style={styles.card}>
            <View style={styles.row}>
              <View style={styles.tile}>
                <Ionicons name="school-outline" size={20} color={colors.primaryText} />
              </View>
              <View style={styles.rowText}>
                <AppText style={styles.rowTitle} numberOfLines={2}>
                  {vm.school ?? t.profile.noSchool}
                </AppText>
                {vm.school ? (
                  <AppText variant="caption" style={styles.rowSub} numberOfLines={2}>
                    {vm.schoolLine}
                  </AppText>
                ) : null}
              </View>
            </View>
          </Card>
        </Section>

        <Section title={t.groups.mine}>
          <Card style={styles.card}>
            {vm.groups.length > 0 ? (
              <GroupTags names={vm.groups} max={vm.groups.length} />
            ) : (
              <AppText variant="caption" style={styles.rowSub}>
                {t.groups.none}
              </AppText>
            )}
          </Card>
        </Section>

        <Section title={t.profile.device}>
          <Card style={styles.card}>
            <View style={styles.row}>
              <View style={styles.tile}>
                <Ionicons name="phone-portrait-outline" size={20} color={colors.primaryText} />
              </View>
              <View style={styles.rowText}>
                <AppText style={styles.rowTitle} numberOfLines={2}>
                  {vm.device}
                </AppText>
                <AppText variant="caption" style={styles.rowSub} numberOfLines={2}>
                  {vm.lastSync}
                </AppText>
              </View>
            </View>
          </Card>
        </Section>

        <Pressable
          onPress={() => void vm.requestSignOut()}
          accessibilityRole="button"
          style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
        >
          <Ionicons name="log-out-outline" size={20} color={colors.dangerFill} />
          <AppText variant="button" style={styles.signOutText}>
            {t.profile.signOut}
          </AppText>
        </Pressable>
        <AppText variant="caption" style={styles.note}>
          {t.profile.managedNote}
        </AppText>
      </ScrollView>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.section}>
      <AppText variant="caption" accessibilityRole="header" style={styles.sectionTitle}>
        {title.toUpperCase()}
      </AppText>
      {children}
    </View>
  );
}

const AVATAR = 96;

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    bandSpacer: { height: 40 },
    scroll: { flex: 1 },
    content: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl, gap: spacing.sm },
    identity: { alignItems: 'center', marginTop: -(AVATAR / 2 + 24), gap: 2 },
    avatar: {
      width: AVATAR,
      height: AVATAR,
      borderRadius: AVATAR / 2,
      backgroundColor: colors.proof,
      borderWidth: 4,
      borderColor: colors.background,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    photo: { width: '100%', height: '100%' },
    initials: { fontSize: 34, fontWeight: '700', color: colors.onAccent },
    name: { fontSize: 22, marginTop: spacing.sm, textAlign: 'center' },
    email: { color: colors.textSecondary },
    roleChip: { marginTop: spacing.sm, backgroundColor: colors.peach, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 4 },
    roleText: { color: colors.info, fontWeight: '700', fontSize: 12 },
    section: { gap: 6, marginTop: spacing.sm },
    sectionTitle: { color: colors.textSecondary, fontSize: 11, fontWeight: '700', letterSpacing: 1, textAlign: 'left', paddingHorizontal: 4 },
    card: { padding: spacing.md, borderRadius: radius.md, gap: spacing.sm, maxWidth: undefined },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4 },
    rowText: { flex: 1, gap: 2 },
    rowTitle: { textAlign: 'left', fontSize: 14, fontWeight: '700', color: colors.textPrimary },
    rowSub: { textAlign: 'left', color: colors.textSecondary, fontSize: 12 },
    googleBadge: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
    tile: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
    divider: { height: 1, backgroundColor: colors.border },
    splitRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
    strong: { color: colors.textPrimary, fontWeight: '700', fontSize: 12 },
    signOut: {
      marginTop: spacing.md,
      minHeight: 50,
      borderRadius: radius.pill,
      borderWidth: 1.5,
      borderColor: colors.dangerFill,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
    },
    signOutText: { color: colors.dangerFill },
    pressed: { opacity: 0.8 },
    note: { textAlign: 'center', color: colors.textSecondary, fontSize: 12, marginTop: spacing.sm, paddingHorizontal: spacing.md },
  });
