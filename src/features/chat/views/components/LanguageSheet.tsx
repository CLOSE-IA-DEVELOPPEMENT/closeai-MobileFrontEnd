import { fr } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, spacing } from '@/themes';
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
  return (
    <BottomSheet visible={visible} title={fr.chat.language.title} onClose={onClose}>
      <AppText variant="caption" style={styles.hint}>
        {fr.chat.language.hint}
      </AppText>
      {LANGUAGES.map((option) => (
        <SheetRow
          key={option.code}
          label={option.code === 'auto' ? fr.chat.language.auto : option.label}
          onPress={() => onSelect(option.code)}
          icon={
            <View style={styles.short}>
              <AppText variant="caption" style={styles.shortText}>
                {option.short}
              </AppText>
            </View>
          }
        >
          {selected === option.code ? <Ionicons name="checkmark" size={22} color={colors.primary} /> : null}
        </SheetRow>
      ))}
      <AppText variant="caption" style={styles.note}>
        {fr.chat.language.note}
      </AppText>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  hint: { textAlign: 'center', color: colors.textSecondary, marginBottom: spacing.xs },
  note: { textAlign: 'center', color: colors.textMuted, marginTop: spacing.sm, fontSize: 11 },
  short: {
    minWidth: 40,
    alignItems: 'center',
    backgroundColor: colors.surfaceTint,
    borderRadius: 8,
    paddingVertical: 3,
  },
  shortText: { color: colors.primary, fontWeight: '700', fontSize: 11 },
});
