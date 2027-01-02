import { BottomSheet, SheetRow } from '@/features/chat/views/components/BottomSheet';
import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useProfilePhoto } from '../../viewmodels/useProfilePhoto';

// Photo de l'utilisateur : la choisir dans la galerie, la prendre avec l'appareil, ou la retirer.
export function ProfilePhotoEditor() {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const vm = useProfilePhoto();
  const action = vm.photo ? t.profilePhoto.change : t.profilePhoto.add;

  return (
    <>
      <View style={styles.row}>
        <Pressable
          onPress={vm.openSheet}
          disabled={vm.busy}
          accessibilityRole="button"
          accessibilityLabel={action}
          accessibilityState={{ busy: vm.busy, disabled: vm.busy }}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <View style={styles.avatar}>
            {vm.photo ? (
              <Image source={{ uri: vm.photo }} style={styles.photo} contentFit="cover" transition={150} />
            ) : (
              <AppText style={styles.initials}>{vm.initials}</AppText>
            )}
            {vm.busy ? (
              <View style={styles.loading}>
                <ActivityIndicator color={colors.white} />
              </View>
            ) : null}
          </View>
          <View style={styles.badge}>
            <Ionicons name="camera" size={15} color={colors.onPrimary} />
          </View>
        </Pressable>

        <View style={styles.texts}>
          <AppText style={styles.name} numberOfLines={2}>
            {vm.name}
          </AppText>
          <AppText variant="caption" style={styles.email} numberOfLines={1}>
            {vm.email}
          </AppText>
          <Pressable
            onPress={vm.openSheet}
            disabled={vm.busy}
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, (pressed || vm.busy) && styles.pressed]}
          >
            <AppText variant="button" style={styles.buttonText}>
              {vm.busy ? t.profilePhoto.saving : action}
            </AppText>
          </Pressable>
        </View>
      </View>

      {vm.feedback ? (
        <AppText
          variant="caption"
          accessibilityLiveRegion="polite"
          style={vm.feedback.tone === 'error' ? styles.error : styles.success}
        >
          {vm.feedback.message}
        </AppText>
      ) : null}

      <BottomSheet visible={vm.sheetOpen} title={t.profilePhoto.title} onClose={vm.dismissSheet}>
        <SheetRow
          label={t.profilePhoto.gallery}
          icon={<Ionicons name="images-outline" size={22} color={colors.primaryText} />}
          onPress={() => void vm.choose('gallery')}
        />
        <SheetRow
          label={t.profilePhoto.camera}
          icon={<Ionicons name="camera-outline" size={22} color={colors.primaryText} />}
          onPress={() => void vm.choose('camera')}
        />
        {vm.canRemove ? (
          <SheetRow
            danger
            label={t.profilePhoto.remove}
            icon={<Ionicons name="trash-outline" size={22} color={colors.danger} />}
            onPress={() => void vm.remove()}
          />
        ) : null}
      </BottomSheet>
    </>
  );
}

const AVATAR = 84;

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    avatar: {
      width: AVATAR,
      height: AVATAR,
      borderRadius: AVATAR / 2,
      backgroundColor: colors.proof,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    photo: { width: '100%', height: '100%' },
    initials: { fontSize: 30, fontWeight: '700', color: colors.onAccent },
    loading: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.overlay },
    badge: {
      position: 'absolute',
      right: -2,
      bottom: -2,
      width: 30,
      height: 30,
      borderRadius: 15,
      borderWidth: 2,
      borderColor: colors.surface,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    texts: { flex: 1, alignItems: 'flex-start', gap: 2 },
    name: { color: colors.textPrimary, fontSize: 16, fontWeight: '700', textAlign: 'left' },
    email: { color: colors.textSecondary, textAlign: 'left' },
    button: {
      marginTop: spacing.xs,
      minHeight: 44,
      justifyContent: 'center',
      borderRadius: radius.pill,
      borderWidth: 1.5,
      borderColor: colors.primaryText,
      paddingHorizontal: spacing.md,
    },
    buttonText: { color: colors.primaryText, fontSize: 14 },
    pressed: { opacity: 0.7 },
    error: { color: colors.danger, textAlign: 'left' },
    success: { color: colors.success, textAlign: 'left' },
  });
