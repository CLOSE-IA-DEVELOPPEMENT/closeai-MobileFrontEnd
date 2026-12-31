import { useThemedStyles, type ThemeColors } from '@/themes';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

type Props = { uri: string; label: string; onError: () => void };


export function ImageViewer({ uri, label, onError }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.container}>
      <Image
        source={{ uri }}
        contentFit="contain"
        style={styles.image}
        accessibilityLabel={label}
        onError={() => onError()}
      />
    </View>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.peach },
  image: { flex: 1 },
});
