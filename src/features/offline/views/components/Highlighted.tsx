import { colors } from '@/themes';
import type { StyleProp, TextStyle } from 'react-native';
import { Text } from 'react-native';
import { HIT_END, HIT_START } from '../../models/offline.types';

// Affiche un extrait dont les mots trouvés sont entourés de marqueurs (voir la recherche SQLite).
export function Highlighted({ text, style }: { text: string; style?: StyleProp<TextStyle> }) {
  const parts: { value: string; hit: boolean }[] = [];
  let hit = false;
  let buffer = '';
  for (const char of text) {
    if (char === HIT_START || char === HIT_END) {
      if (buffer) parts.push({ value: buffer, hit });
      buffer = '';
      hit = char === HIT_START;
    } else {
      buffer += char;
    }
  }
  if (buffer) parts.push({ value: buffer, hit });
  return (
    <Text style={style}>
      {parts.map((part, index) => (
        <Text key={index} style={part.hit ? { fontWeight: '700', color: colors.primary, backgroundColor: colors.proofSoft } : undefined}>
          {part.value}
        </Text>
      ))}
    </Text>
  );
}
