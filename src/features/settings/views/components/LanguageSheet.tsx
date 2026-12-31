import { BottomSheet } from '@/features/chat/views/components/BottomSheet';
import { LOCALES, useStrings, type Locale } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

type Props = { visible: boolean; value: Locale; onClose: () => void; onSelect: (locale: Locale) => void };

// Choix de la langue de l'interface : Français / English.
export function LanguageSheet({ visible, value, onClose, onSelect }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <BottomSheet visible={visible} title={t.settings.languageSheetTitle} onClose={onClose}>
      <View style={styles.list} accessibilityRole="radiogroup">
        {LOCALES.map((locale) => {
          const selected = locale === value;
          return (
            <Pressable
              key={locale}
              onPress={() => onSelect(locale)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={t.settings.languages[locale]}
              style={({ pressed }) => [styles.option, selected && styles.optionOn, pressed && styles.pressed]}
            >
              <AppText variant="button" style={[styles.label, selected && styles.labelOn]}>
                {t.settings.languages[locale]}
              </AppText>
              {selected ? (
                <Ionicons name="checkmark-circle" size={22} color={colors.primaryText} />
              ) : (
                <View style={styles.radio} />
              )}
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    list: { gap: spacing.sm, paddingVertical: spacing.sm },
    option: {
      minHeight: 54,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.md,
      borderRadius: radius.md,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    optionOn: { borderColor: colors.primaryText, backgroundColor: colors.peach },
    pressed: { opacity: 0.85 },
    label: { color: colors.textPrimary, fontWeight: '600' },
    labelOn: { color: colors.primaryText, fontWeight: '700' },
    radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.iconInactive },
  });
