import { useAuth, type AuthUser } from '@/features/auth';
import { getInitials } from '@/features/menu/utils/initials';
import { openSystemSettings } from '@/features/notifications/services/pushService';
import { useStrings } from '@/i18n';
import { useDialog } from '@/shared/dialogs/DialogProvider';
import { useState } from 'react';
import {
  isUploadedPhoto,
  pickProfilePhoto,
  ProfilePhotoError,
  removeProfilePhoto,
  uploadProfilePhoto,
  type PhotoSource,
} from '../services/profilePhotoService';

type Feedback = { tone: 'success' | 'error'; message: string };

// La feuille du bas doit être fermée avant d'ouvrir la galerie : deux fenêtres ne peuvent pas se superposer.
const SHEET_CLOSING_MS = 350;

export function useProfilePhoto() {
  const t = useStrings();
  const { user, updateUser } = useAuth();
  const { confirm } = useDialog();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const name = user?.name?.trim() || user?.email.split('@')[0] || '';

  const save = async (request: () => Promise<AuthUser>, message: string) => {
    setBusy(true);
    try {
      await updateUser(await request());
      setFeedback({ tone: 'success', message });
    } catch (error) {
      const kind = error instanceof ProfilePhotoError ? error.kind : 'unknown';
      setFeedback({ tone: 'error', message: t.profilePhoto.errors[kind] });
    }
    setBusy(false);
  };

  const closeSheet = async () => {
    setSheetOpen(false);
    setFeedback(null);
    await new Promise((resolve) => setTimeout(resolve, SHEET_CLOSING_MS));
  };

  const choose = async (source: PhotoSource) => {
    await closeSheet();
    let picked;
    try {
      picked = await pickProfilePhoto(source);
    } catch {
      setFeedback({ tone: 'error', message: t.profilePhoto.errors.unknown });
      return;
    }
    if (picked.kind === 'cancelled') return;
    if (picked.kind === 'permission_denied') {
      const openIt = await confirm({
        icon: 'camera-outline',
        title: t.profilePhoto.cameraDeniedTitle,
        message: t.profilePhoto.cameraDeniedMessage,
        confirmLabel: t.notificationCenter.openSettings,
        cancelLabel: t.notificationCenter.notNow,
      });
      if (openIt) openSystemSettings();
      return;
    }
    const { uri } = picked;
    await save(() => uploadProfilePhoto(uri), t.profilePhoto.saved);
  };

  const remove = async () => {
    await closeSheet();
    const accepted = await confirm({
      icon: 'trash-outline',
      danger: true,
      title: t.profilePhoto.removeTitle,
      message: t.profilePhoto.removeMessage,
      confirmLabel: t.profilePhoto.remove,
      cancelLabel: t.profile.cancel,
    });
    if (accepted) await save(removeProfilePhoto, t.profilePhoto.removed);
  };

  return {
    name,
    email: user?.email ?? '',
    photo: user?.photo ?? null,
    initials: getInitials(name),
    canRemove: isUploadedPhoto(user?.photo),
    sheetOpen,
    openSheet: () => setSheetOpen(true),
    dismissSheet: () => setSheetOpen(false),
    busy,
    feedback,
    choose,
    remove,
  };
}
