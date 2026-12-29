import { fr } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { PanelButton } from './PanelButton';

type Props = { canAskAgain: boolean; onAllow: () => void };

export function CameraPermission({ canAskAgain, onAllow }: Props) {
  return (
    <View style={styles.container}>
      <Ionicons name="camera-outline" size={48} color={colors.peach} />
      <AppText style={styles.text}>{fr.assistance.permission.message}</AppText>
      <View style={styles.row}>
        <PanelButton
          tone="action"
          icon={canAskAgain ? 'camera' : 'settings-outline'}
          label={canAskAgain ? fr.assistance.permission.allow : fr.assistance.permission.settings}
          onPress={onAllow}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xl },
  text: { color: colors.white },
  row: { flexDirection: 'row' },
});
