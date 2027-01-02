import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { LANGUAGES, type LanguageCode } from '../../utils/languages';
import { BottomSheet, SheetRow } from './BottomSheet';

type Props = {
  visible: boolean;
  selected: LanguageCode;
  onSelect: (code: LanguageCode) => void;
  onClose: () => void;
};

// Choix de la langue des réponses et de la voix (dictée et lecture).
export function LanguageSheet({ visible, selected, onSelect, onClose }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <BottomSheet visible={visible} title={t.chat.language.title} onClose={onClose}>
      <AppText variant="caption" style={styles.hint}>
        {t.chat.language.hint}
      </AppText>
      {LANGUAGES.map((option) => (
        <SheetRow
          key={option.code}
          label={option.code === 'auto' ? t.chat.language.auto : option.label}
          onPress={() => onSelect(option.code)}
          icon={
            <View style={styles.short}>
              <AppText variant="caption" style={styles.shortText}>
                {option.short}
              </AppText>
            </View>
          }
        >
          {selected === option.code ? <Ionicons name="checkmark" size={22} color={colors.primaryText} /> : null}
        </SheetRow>
      ))}
      <AppText variant="caption" style={styles.note}>
        {t.chat.language.note}
      </AppText>
    </BottomSheet>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  hint: { textAlign: 'center', color: colors.textSecondary, marginBottom: spacing.xs },
  note: { textAlign: 'center', color: colors.textMuted, marginTop: spacing.sm, fontSize: 11 },
  short: {
    minWidth: 40,
    alignItems: 'center',
    backgroundColor: colors.surfaceTint,
    borderRadius: 8,
    paddingVertical: 3,
  },
  shortText: { color: colors.primaryText, fontWeight: '700', fontSize: 11 },
});
