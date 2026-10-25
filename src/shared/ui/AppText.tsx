import { colors, typography } from '@/themes';
import { StyleSheet, Text, TextProps } from 'react-native';

type Variant = 'brand' | 'tagline' | 'title' | 'body' | 'button' | 'caption' | 'link';
type Props = TextProps & { variant?: Variant };

export function AppText({ variant = 'body', style, ...rest }: Props) {
  return <Text style={[styles[variant], style]} {...rest} />;
}

const styles = StyleSheet.create({
  brand: {
    fontSize: typography.size.brand,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
  },
  tagline: {
    fontSize: typography.size.body,
    color: colors.textSecondary,
  },
  title: {
    fontSize: typography.size.title,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
  },
  body: {
    fontSize: typography.size.body,
    lineHeight: 22,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  button: {
    fontSize: typography.size.button,
    fontWeight: typography.weight.semibold,
    color: colors.textPrimary,
  },
  caption: {
    fontSize: typography.size.caption,
    color: colors.textSecondary,
  },
  link: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.semibold,
    color: colors.link,
  },
});