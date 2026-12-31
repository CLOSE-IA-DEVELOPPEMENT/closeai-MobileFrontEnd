import { AppText } from '@/shared/ui';
import { fontFamilyFor, useColors } from '@/themes';
import { Text, type StyleProp, type TextStyle } from 'react-native';
import { splitHighlight } from '../../utils/highlight';

type Props = { text: string; query: string; style?: StyleProp<TextStyle> };

// Extrait avec les mots recherchés mis en évidence.
export function HighlightedText({ text, query, style }: Props) {
  const colors = useColors();
  const segments = splitHighlight(text, query);
  return (
    <AppText style={style}>
      {segments.map((segment, index) =>
        segment.match ? (
          <Text
            key={index}
            style={{
              backgroundColor: colors.proofSoft,
              color: colors.textPrimary,
              fontFamily: fontFamilyFor('600'),
            }}
          >
            {segment.text}
          </Text>
        ) : (
          <Text key={index}>{segment.text}</Text>
        ),
      )}
    </AppText>
  );
}
