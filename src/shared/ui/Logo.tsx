import { Image } from 'react-native';

type Props = { size?: number };

export function Logo({ size = 140 }: Props) {
  return (
    <Image
      source={require('../../../assets/images/logo-icon.png')}
      style={{ width: size, height: size }}
      resizeMode="contain"
      accessibilityLabel="Logo Close IA"
    />
  );
}