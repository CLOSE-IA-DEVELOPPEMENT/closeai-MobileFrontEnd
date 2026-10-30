import { colors } from '@/themes';
import { ReactNode } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackgroundShapes } from './BackgroundShapes';
import { SoftBackground } from './SoftBackground';

type Props = {
  children: ReactNode;
  background?: 'plain' | 'shapes' | 'soft';
  style?: StyleProp<ViewStyle>;
};

export function Screen({ children, background = 'plain', style }: Props) {
  return (
    <View style={styles.root}>
      {background === 'shapes' && <BackgroundShapes />}
      {background === 'soft' && <SoftBackground />}
      <SafeAreaView style={[styles.safe, style]}>{children}</SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1 },
});