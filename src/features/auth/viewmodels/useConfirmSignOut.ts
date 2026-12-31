import { useDialog } from '@/shared/dialogs/DialogProvider';
import { useStrings } from '@/i18n';
import { useAuth } from './AuthContext';

// Demande confirmation (boîte de dialogue Close IA) puis déconnecte.
export function useConfirmSignOut() {
  const t = useStrings();
  const { signOut } = useAuth();
  const { confirm } = useDialog();
  return async () => {
    const accepted = await confirm({
      icon: 'log-out-outline',
      danger: true,
      title: t.profile.signOutTitle,
      message: t.profile.signOutMessage,
      confirmLabel: t.profile.signOut,
      cancelLabel: t.profile.cancel,
    });
    if (accepted) signOut();
  };
}
