import { Image } from 'react-native';

export function Logo({ size = 88 }: { size?: number }) {
  return (
    <Image
      source={require('../../../assets/images/logo.png')}
      style={{ width: size, height: size * 0.82 }}
      resizeMode="contain"
    />
  );
}