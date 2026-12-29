import { ConnectionDot, type ConnectionStatus } from '@/features/connection';
import { fr } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors } from '@/themes';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

type Props = {
  initials: string;
  photo: string | null;
  status: ConnectionStatus;
  size?: number;
};


export function MenuAvatar({ initials, photo, status, size = 56 }: Props) {
  return (
    <View
      style={{ width: size, height: size }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={fr.connection[status]}
    >
      <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}>
        {photo ? (
          <Image source={{ uri: photo }} style={styles.photo} contentFit="cover" />
        ) : (
          <AppText style={styles.initials}>{initials}</AppText>
        )}
      </View>
      <View style={styles.dot}>
        <ConnectionDot status={status} size={16} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { backgroundColor: colors.proof, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  initials: { fontSize: 20, fontWeight: '700', color: colors.primary },
  dot: { position: 'absolute', right: -2, bottom: -2 },
});