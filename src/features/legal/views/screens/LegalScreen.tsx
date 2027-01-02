import { useStrings } from '@/i18n';
import { AppText, Screen, ScreenHeader } from '@/shared/ui';
import { radius, spacing, useThemedStyles, type ThemeColors } from '@/themes';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

type Tab = 'terms' | 'privacy';

// « Informations légales » : conditions d'utilisation et confidentialité.
export function LegalScreen() {
  const t = useStrings();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(params.tab === 'privacy' ? 'privacy' : 'terms');
  const sections = tab === 'terms' ? t.legal.terms : t.legal.privacy;

  return (
    <Screen edges={['left', 'right']}>
      <ScreenHeader title={t.legal.title} onBack={() => (router.canGoBack() ? router.back() : router.replace('/settings' as never))} backLabel={t.legal.back} />
      <View style={styles.tabs} accessibilityRole="tablist">
        {(['terms', 'privacy'] as Tab[]).map((key) => {
          const on = tab === key;
          return (
            <Pressable key={key} onPress={() => setTab(key)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[styles.tab, on && styles.tabOn]}>
              <AppText variant="caption" style={[styles.tabText, on && styles.tabTextOn]} numberOfLines={1}>
                {t.legal.tabs[key]}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <AppText variant="caption" style={styles.updated}>
          {t.legal.updated(t.legal.updatedAt)}
        </AppText>
        {sections.map((section) => (
          <View key={section.title} style={styles.section}>
            <AppText style={styles.sectionTitle} accessibilityRole="header">
              {section.title}
            </AppText>
            <AppText style={styles.body}>{section.body}</AppText>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    scroll: { flex: 1 },
    tabs: { flexDirection: 'row', marginHorizontal: spacing.md, marginTop: spacing.md, backgroundColor: colors.neutralSurface, borderRadius: radius.pill, padding: 4 },
    tab: { flex: 1, minHeight: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
    tabOn: { backgroundColor: colors.primary },
    tabText: { color: colors.textSecondary, fontWeight: '600' },
    tabTextOn: { color: colors.onPrimary, fontWeight: '700' },
    content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md },
    updated: { color: colors.textSecondary, textAlign: 'left' },
    section: { gap: 4 },
    sectionTitle: { color: colors.primaryText, fontWeight: '700', fontSize: 15, textAlign: 'left' },
    body: { color: colors.textPrimary, fontSize: 14, lineHeight: 21, textAlign: 'left' },
  });
