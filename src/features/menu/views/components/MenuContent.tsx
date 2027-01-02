import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { MenuItem } from '../../models/menu.types';
import { useMenuViewModel } from '../../viewmodels/useMenuViewModel';
import { MenuAvatar } from './MenuAvatar';
import { MenuItemRow } from './MenuItemRow';

type Props = { onSelect: (item: MenuItem) => void; onClose: () => void; onSignOut: () => void };


export function MenuContent({ onSelect, onClose, onSignOut }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const vm = useMenuViewModel();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable
          onPress={onClose}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t.menu.close}
          style={[styles.closeButton, { top: insets.top + spacing.sm }]}
        >
          <Ionicons name="close" size={24} color={colors.white} />
        </Pressable>

        <MenuAvatar initials={vm.initials} photo={vm.photo} status={vm.connection} />
        <AppText style={styles.name} numberOfLines={1}>
          {vm.name}
        </AppText>
      </View>

      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {vm.items.map((item) => (
          <MenuItemRow key={item.key} item={item} onPress={onSelect} />
        ))}
        <View style={styles.divider} />
        <MenuItemRow item={vm.arItem} onPress={onSelect} />
        <MenuItemRow item={vm.scannerItem} onPress={onSelect} />
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <Pressable
          onPress={onSignOut}
          accessibilityRole="button"
          accessibilityLabel={t.menu.signOut}
          style={({ pressed }) => [styles.signOut, pressed && styles.signOutPressed]}
        >
          <Ionicons name="log-out-outline" size={22} color={colors.primaryText} />
          <AppText style={styles.signOutText}>{t.menu.signOut}</AppText>
        </Pressable>
        {vm.version ? (
          <AppText variant="caption" style={styles.version}>
            {t.menu.version(vm.version)}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.backgroundLight },
  header: {
    backgroundColor: colors.band,
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 6,
    alignItems: 'flex-start',
  },
  closeButton: {
    position: 'absolute',
    right: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 18, fontWeight: '700', color: colors.white, marginTop: 8, textAlign: 'left' },
  list: { flex: 1, paddingTop: spacing.sm },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm, marginHorizontal: 20 },
  footer: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm },
  signOut: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: 20,
  },
  signOutPressed: { backgroundColor: colors.border },
  signOutText: { fontSize: 15, fontWeight: '600', color: colors.primaryText },
  version: { paddingHorizontal: 20, color: colors.textMuted, textAlign: 'left' },
});
