import { colors } from '@/themes';
import { Image, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

type Props = { size?: number };

export function Logo({ size = 76 }: Props) {
  const glow = size * 2.2;
  const offset = -(glow - size) / 2;

  return (
    <View style={{ width: size, height: size }}>
      <Svg
        width={glow}
        height={glow}
        pointerEvents="none"
        style={{ position: 'absolute', left: offset, top: offset }}
      >
        <Defs>
          <RadialGradient id="logoGlow" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor={colors.glow} stopOpacity={0.35} />
            <Stop offset="0.6" stopColor={colors.glow} stopOpacity={0.12} />
            <Stop offset="1" stopColor={colors.glow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#logoGlow)" />
      </Svg>
      <Image
        source={require('../../../assets/images/logo-icon.png')}
        style={{ width: size, height: size }}
        resizeMode="contain"
        accessibilityLabel="Logo Close IA"
      />
    </View>
  );
}