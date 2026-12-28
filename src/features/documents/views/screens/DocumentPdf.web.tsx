import { AppText } from '@/shared/ui';
import { colors, radius, spacing } from '@/themes';
import * as Linking from 'expo-linking';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { DocumentPdfProps } from './DocumentPdf.types';

export function DocumentPdf({ sourceUrl, onError, openLabel, webHint }: DocumentPdfProps) {
  const [opening, setOpening] = useState(false);

  const openPdf = async () => {
    setOpening(true);
    try {
      await Linking.openURL(sourceUrl);
    } catch {
      onError();
    } finally {
      setOpening(false);
    }
  };

  return (
    <View style={styles.container}>
      <AppText variant="body" style={styles.message}>
        {webHint}
      </AppText>
      <Pressable
        onPress={openPdf}
        disabled={opening}
        accessibilityRole="button"
        style={styles.button}
      >
        <AppText variant="button" style={styles.buttonText}>
          {openLabel}
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  message: { textAlign: 'center' },
  button: {
    minHeight: 48,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  buttonText: { color: colors.onAccent, fontWeight: '700' },
});
