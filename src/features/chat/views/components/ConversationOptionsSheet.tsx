import { useStrings } from '@/i18n';
import { useColors } from '@/themes';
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
  const t = useStrings();
  const colors = useColors();
  return (
    <BottomSheet visible={visible} title={title ?? t.chat.newConversation} onClose={onClose}>
      <SheetRow
        label={t.chat.sheet.rename}
        icon={<Ionicons name="pencil-outline" size={22} color={colors.primaryText} />}
        onPress={onRename}
      />
      <SheetRow
        label={t.chat.sheet.changeSpace}
        icon={<Ionicons name="folder-open-outline" size={22} color={colors.primaryText} />}
        onPress={onChangeSpace}
      />
      <SheetRow
        label={t.chat.sheet.delete}
        danger
        icon={<Ionicons name="trash-outline" size={22} color={colors.danger} />}
        onPress={onDelete}
      />
      <SheetRow label={t.chat.sheet.cancel} onPress={onClose} />
    </BottomSheet>
  );
}
