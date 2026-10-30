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
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: typography.size.micro,
    fontWeight: typography.weight.medium,
    color: colors.textMuted,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  title: {
    fontSize: typography.size.welcome,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
  },
  body: {
    fontSize: typography.size.body,
    lineHeight: 21,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  button: {
    fontSize: typography.size.button,
    fontWeight: typography.weight.medium,
    color: colors.textPrimary,
  },
  caption: {
    fontSize: typography.size.caption,
    color: colors.textSecondary,
  },
  link: {
    fontSize: typography.size.caption,
    fontWeight: typography.weight.semibold,
    color: colors.link,
  },
});