import { useDrawer } from '@/features/menu';
import { ProfilePhotoEditor } from '@/features/profile';
import { useStrings } from '@/i18n';
import { routes } from '@/shared/navigation/routes';
import { AppText, Screen, ScreenHeader } from '@/shared/ui';
import {
  ACCENTS,
  ACCENT_KEYS,
  radius,
  spacing,
  useColors,
  useThemedStyles,
  type Appearance,
  type TextSize,
  type ThemeColors,
  type ThemeMode,
} from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSettingsViewModel } from '../../viewmodels/useSettingsViewModel';
import { LanguageSheet } from '../components/LanguageSheet';
import { Divider, LinkRow, SettingsLabel, SettingsSection, ToggleRow } from '../components/SettingsParts';
import { TimePickerSheet } from '../components/TimePickerSheet';

const MODES: { key: ThemeMode; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'auto', icon: 'phone-portrait-outline' },
  { key: 'light', icon: 'sunny-outline' },
  { key: 'dark', icon: 'moon-outline' },
  { key: 'scheduled', icon: 'time-outline' },
];
const SIZES: TextSize[] = ['small', 'normal', 'large'];

// « Paramètres » : apparence (thème, accent, taille), langue, notifications, accessibilité.
export function SettingsScreen() {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const { open: openMenu } = useDrawer();
  const vm = useSettingsViewModel();
  const a: Appearance = vm.appearance;

  return (
    <Screen edges={['left', 'right']}>
      <ScreenHeader title={t.settings.title} onMenu={openMenu} menuLabel={t.settings.menu} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SettingsSection title={t.profilePhoto.title}>
          <ProfilePhotoEditor />
        </SettingsSection>

        <SettingsSection title={t.settings.appearance}>
          <SettingsLabel>{t.settings.theme}</SettingsLabel>
          <View style={styles.tiles} accessibilityRole="radiogroup">
            {MODES.map(({ key, icon }) => {
              const on = a.mode === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => vm.update({ mode: key })}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={t.settings.themes[key]}
                  style={[styles.tile, on && styles.tileOn]}
                >
                  <Ionicons name={icon} size={22} color={on ? colors.primaryText : colors.textSecondary} />
                  <AppText variant="caption" style={[styles.tileLabel, on && styles.tileLabelOn]} numberOfLines={1}>
                    {t.settings.themes[key]}
                  </AppText>
                  {key === 'auto' ? (
                    <AppText variant="caption" style={styles.tileHint} numberOfLines={1}>
                      {t.settings.themes.autoHint}
                    </AppText>
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          {a.mode === 'scheduled' ? (
            <View style={styles.schedule}>
              <AppText variant="caption" style={styles.scheduleText}>
                {t.settings.darkTheme}
              </AppText>
              <Pressable onPress={() => vm.openTime('darkFrom')} accessibilityRole="button" accessibilityLabel={t.settings.timeFromLabel} style={styles.pill}>
                <AppText style={styles.pillText}>{a.darkFrom}</AppText>
              </Pressable>
              <AppText variant="caption" style={styles.scheduleText}>
                {t.settings.timeTo}
              </AppText>
              <Pressable onPress={() => vm.openTime('darkTo')} accessibilityRole="button" accessibilityLabel={t.settings.timeToLabel} style={styles.pill}>
                <AppText style={styles.pillText}>{a.darkTo}</AppText>
              </Pressable>
            </View>
          ) : null}

          <Divider />
          <SettingsLabel>{t.settings.accent}</SettingsLabel>
          <View style={styles.accents} accessibilityRole="radiogroup">
            {ACCENT_KEYS.map((key) => {
              const on = a.accent === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => vm.update({ accent: key })}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={t.settings.accents[key]}
                  style={[styles.accentRing, on && { borderColor: ACCENTS[key].light }]}
                >
                  <View style={[styles.accentDot, { backgroundColor: ACCENTS[key].light }]}>
                    {on ? <Ionicons name="checkmark" size={18} color="#FFFFFF" /> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.preview}>
            <View style={styles.previewButton}>
              <AppText variant="button" style={styles.previewButtonText}>
                {t.settings.buttonPreview}
              </AppText>
            </View>
            <View style={styles.previewChip}>
              <AppText variant="caption" style={styles.previewChipText}>
                {t.settings.available}
              </AppText>
            </View>
          </View>

          <Divider />
          <SettingsLabel>{t.settings.textSize}</SettingsLabel>
          <View style={styles.segment} accessibilityRole="radiogroup">
            {SIZES.map((size, index) => {
              const on = a.textSize === size;
              return (
                <Pressable
                  key={size}
                  onPress={() => vm.update({ textSize: size })}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={t.settings.sizes[size]}
                  style={[styles.segmentItem, on && styles.segmentOn]}
                >
                  <AppText style={[styles.aa, { fontSize: 13 + index * 3 }, on && styles.segmentTextOn]}>Aa</AppText>
                  <AppText variant="caption" style={[styles.segmentText, on && styles.segmentTextOn]}>
                    {t.settings.sizes[size]}
                  </AppText>
                </Pressable>
              );
            })}
          </View>

          <Divider />
          <LinkRow icon="language-outline" label={t.settings.language} value={vm.languageLabel} onPress={vm.openLanguage} />
        </SettingsSection>

        <SettingsSection title={t.settings.notifications}>
          <ToggleRow label={t.settings.notifDocument} value={a.notifyDocument} onChange={(v) => void vm.toggleDocumentNotifications(v)} />
          <Divider />
          <ToggleRow label={t.settings.notifSync} value={a.notifySync} onChange={(v) => vm.update({ notifySync: v })} />
        </SettingsSection>

        <SettingsSection title={t.settings.accessibility}>
          <ToggleRow label={t.settings.highContrast} value={a.highContrast} onChange={(v) => vm.update({ highContrast: v })} />
          <Divider />
          <ToggleRow label={t.settings.reduceMotion} value={a.reduceMotion} onChange={(v) => vm.update({ reduceMotion: v })} />
        </SettingsSection>

        <SettingsSection title={t.settings.legal}>
          <LinkRow icon="document-text-outline" label={t.settings.legal} onPress={() => router.push(routes.about as never)} />
        </SettingsSection>

        {vm.version ? (
          <AppText variant="caption" style={styles.version}>
            {t.settings.version(vm.version)}
          </AppText>
        ) : null}
      </ScrollView>

      <LanguageSheet visible={vm.languageOpen} value={vm.locale} onClose={vm.closeLanguage} onSelect={vm.chooseLanguage} />
      <TimePickerSheet
        visible={vm.timeTarget !== null}
        title={vm.timeTarget === 'darkTo' ? t.settings.timeToLabel : t.settings.timeFromLabel}
        value={vm.timeValue}
        onCancel={vm.closeTime}
        onConfirm={vm.confirmTime}
      />
    </Screen>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    scroll: { flex: 1 },
    content: { paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xl, gap: spacing.xs },
    tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    tile: {
      flexBasis: '47%',
      flexGrow: 1,
      minHeight: 72,
      borderRadius: radius.md,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.background,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
      padding: spacing.sm,
    },
    tileOn: { borderColor: colors.primaryText, backgroundColor: colors.peach },
    tileLabel: { color: colors.textSecondary, fontWeight: '600' },
    tileLabelOn: { color: colors.primaryText, fontWeight: '700' },
    tileHint: { color: colors.textSecondary, fontSize: 10 },
    schedule: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
    scheduleText: { color: colors.textSecondary },
    pill: { backgroundColor: colors.neutralSurface, borderRadius: radius.pill, paddingHorizontal: 14, minHeight: 36, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
    pillText: { color: colors.textPrimary, fontWeight: '700' },
    accents: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'space-between' },
    accentRing: { width: 48, height: 48, borderRadius: 24, borderWidth: 2.5, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
    accentDot: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    preview: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    previewButton: { backgroundColor: colors.primary, borderRadius: radius.pill, paddingHorizontal: 18, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
    previewButtonText: { color: colors.onPrimary },
    previewChip: { backgroundColor: colors.status.success.background, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 4 },
    previewChipText: { color: colors.status.success.text, fontWeight: '700' },
    segment: { flexDirection: 'row', backgroundColor: colors.neutralSurface, borderRadius: radius.md, padding: 4, gap: 4 },
    segmentItem: { flex: 1, minHeight: 56, borderRadius: radius.md - 4, alignItems: 'center', justifyContent: 'center' },
    segmentOn: { backgroundColor: colors.primary },
    aa: { color: colors.textPrimary, fontWeight: '700' },
    segmentText: { color: colors.textSecondary },
    segmentTextOn: { color: colors.onPrimary },
    version: { textAlign: 'center', color: colors.textSecondary, marginTop: spacing.md },
  });
