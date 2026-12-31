import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { fontFamilyFor, useThemedStyles, type ThemeColors } from '@/themes';
import { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, Text } from 'react-native';
import type { Reference } from '@/features/references';
import { splitSegments } from '../../utils/messageSegments';

type Props = {
  content: string;
  references: Reference[];
  streaming?: boolean;
  onMarkerPress: (reference: Reference) => void;
};

// Texte d'une réponse : **gras**, *italique*, `code` et marqueurs [n] jaunes qui ouvrent la source.
export function MessageText({ content, references, streaming = false, onMarkerPress }: Props) {
  const t = useStrings();
  const styles = useThemedStyles(makeStyles);
  const segments = splitSegments(content, references.map((reference) => reference.marker));

  return (
    <AppText style={styles.text}>
      {segments.map((segment, index) => {
        if (segment.kind === 'bold') {
          return (
            <Text key={index} style={styles.bold}>
              {segment.value}
            </Text>
          );
        }
        if (segment.kind === 'italic') {
          return (
            <Text key={index} style={styles.italic}>
              {segment.value}
            </Text>
          );
        }
        if (segment.kind === 'code') {
          return (
            <Text key={index} style={styles.code}>
              {segment.value}
            </Text>
          );
        }
        if (segment.kind === 'marker') {
          const reference = references.find((item) => item.marker === segment.marker);
          if (!reference) return null;
          return (
            <Text
              key={index}
              onPress={() => onMarkerPress(reference)}
              accessibilityRole="link"
              accessibilityLabel={t.chat.markerLabel(segment.marker)}
              style={styles.marker}
            >
              {` ${segment.marker} `}
            </Text>
          );
        }
        return <Text key={index}>{segment.value}</Text>;
      })}
      {streaming ? <Cursor /> : null}
    </AppText>
  );
}

// Curseur clignotant pendant la rédaction.
function Cursor() {
  const styles = useThemedStyles(makeStyles);
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.15, duration: 450, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 450, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return (
    <Text>
      {' '}
      <Animated.Text style={[styles.cursor, { opacity }]}>▍</Animated.Text>
    </Text>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  text: { color: colors.textPrimary, textAlign: 'left', fontSize: 15, lineHeight: 23 },
  // Police personnalisée : la graisse se choisit par le nom de la famille, pas par fontWeight.
  bold: { fontFamily: fontFamilyFor('700') },
  // Poppins n'a pas de variante italique : Android et iOS penchent le texte eux-mêmes.
  italic: { fontStyle: 'italic' },
  code: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 13,
    color: colors.primaryPressed,
    backgroundColor: colors.peach,
  },
  marker: {
    backgroundColor: colors.proof,
    color: colors.onAccent,
    fontFamily: fontFamilyFor('700'),
    fontSize: 12,
  },
  cursor: { color: colors.accent, fontFamily: fontFamilyFor('400') },
});
