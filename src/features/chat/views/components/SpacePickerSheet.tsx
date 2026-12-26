import { listSpaces, type Space } from '@/features/spaces';
import { fr } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet } from 'react-native';
import { BottomSheet, SheetRow } from './BottomSheet';

type Props = {
  visible: boolean;
  currentSpaceId: string | null;
  onClose: () => void;
  onPick: (spaceId: string | null, spaceName: string | null) => void;
};

// Choix de l'espace : « Tous mes espaces » ou un espace de l'utilisateur.
export function SpacePickerSheet({ visible, currentSpaceId, onClose, onPick }: Props) {
  const [spaces, setSpaces] = useState<Space[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    setFailed(false);
    listSpaces()
      .then((list) => !cancelled && setSpaces(list))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [visible]);

  const check = (selected: boolean) =>
    selected ? <Ionicons name="checkmark" size={22} color={colors.primary} /> : null;

  return (
    <BottomSheet visible={visible} title={fr.chat.spacePickerTitle} onClose={onClose}>
      <SheetRow label={fr.chat.allSpaces} onPress={() => onPick(null, null)}>
        {check(currentSpaceId === null)}
      </SheetRow>
      {spaces === null && !failed ? <ActivityIndicator color={colors.primary} style={styles.loader} /> : null}
      {failed ? (
        <AppText variant="caption" style={styles.error}>
          {fr.chat.spacePickerError}
        </AppText>
      ) : null}
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {(spaces ?? []).map((space) => (
          <SheetRow key={space.id} label={space.name} onPress={() => onPick(space.id, space.name)}>
            {check(currentSpaceId === space.id)}
          </SheetRow>
        ))}
      </ScrollView>
      <SheetRow label={fr.chat.sheet.cancel} onPress={onClose} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  list: { maxHeight: 280 },
  loader: { padding: spacing.md },
  error: { color: colors.danger, textAlign: 'center', padding: spacing.sm },
});
