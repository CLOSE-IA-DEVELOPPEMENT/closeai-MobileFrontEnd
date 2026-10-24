import { colors } from '@/themes';
import { ReactNode } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackgroundShapes } from './BackgroundShapes';

type Props = {
  children: ReactNode;
  showShapes?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Screen({ children, showShapes = false, style }: Props) {
  return (
    <View style={styles.root}>
      {showShapes && <BackgroundShapes />}
      <SafeAreaView style={[styles.safe, style]}>{children}</SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1 },
});