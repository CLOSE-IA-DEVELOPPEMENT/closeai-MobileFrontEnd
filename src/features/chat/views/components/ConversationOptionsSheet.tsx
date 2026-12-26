import { fr } from '@/i18n';
import { colors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheet, SheetRow } from './BottomSheet';

type Props = {
  title: string | null;
  visible: boolean;
  onClose: () => void;
  onRename: () => void;
  onChangeSpace: () => void;
  onDelete: () => void;
};

// Feuille « … » de la conversation : Renommer, Changer d'espace, Supprimer, Annuler.
export function ConversationOptionsSheet({ title, visible, onClose, onRename, onChangeSpace, onDelete }: Props) {
  return (
    <BottomSheet visible={visible} title={title ?? fr.chat.newConversation} onClose={onClose}>
      <SheetRow
        label={fr.chat.sheet.rename}
        icon={<Ionicons name="pencil-outline" size={22} color={colors.primary} />}
        onPress={onRename}
      />
      <SheetRow
        label={fr.chat.sheet.changeSpace}
        icon={<Ionicons name="folder-open-outline" size={22} color={colors.primary} />}
        onPress={onChangeSpace}
      />
      <SheetRow
        label={fr.chat.sheet.delete}
        danger
        icon={<Ionicons name="trash-outline" size={22} color={colors.danger} />}
        onPress={onDelete}
      />
      <SheetRow label={fr.chat.sheet.cancel} onPress={onClose} />
    </BottomSheet>
  );
}
