import { ReferenceCard, type Reference } from '@/features/references';
import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { spacing, useThemedStyles, type ThemeColors } from '@/themes';
import { StyleSheet } from 'react-native';
import { BottomSheet } from './BottomSheet';

type Props = {
  visible: boolean;
  references: Reference[];
  onClose: () => void;
  onOpen: (reference: Reference) => void;
};

// Toutes les sources d'une réponse dans une feuille qui défile : la conversation reste centrée sur la réponse.
export function SourcesSheet({ visible, references, onClose, onOpen }: Props) {
  const t = useStrings();
  const styles = useThemedStyles(makeStyles);
  return (
    <BottomSheet visible={visible} title={t.chat.sourcesSheetTitle(references.length)} onClose={onClose} scrollable>
      <AppText variant="caption" style={styles.hint}>
        {t.chat.sourcesHint}
      </AppText>
      {references.map((reference) => (
        <ReferenceCard
          key={reference.id}
          reference={reference}
          onPress={(picked) => {
            onClose();
            // La feuille se ferme avant la navigation, pour ne pas rester affichée derrière le document.
            setTimeout(() => onOpen(picked), 180);
          }}
        />
      ))}
    </BottomSheet>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    hint: { color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.xs },
  });
