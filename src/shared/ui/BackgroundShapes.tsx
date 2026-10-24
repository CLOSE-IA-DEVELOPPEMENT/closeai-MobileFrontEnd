import { colors } from '@/themes';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

export function BackgroundShapes() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 390 844"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Haut gauche : bleu */}
        <Path
          d="M0 0 H128 C124 40 110 62 70 80 C40 94 20 130 0 173 Z"
          fill={colors.shapes.blue}
        />

        {/* Haut droite : vert + trait bleu */}
        <Path
          d="M296 0 H390 V113 C360 100 330 70 310 40 C303 28 298 14 296 0 Z"
          fill={colors.shapes.green}
        />
        <Path
          d="M276 0 C290 30 310 52 340 70 C362 84 380 110 390 162"
          stroke={colors.primary}
          strokeWidth={2}
          fill="none"
        />

        {/* Bas gauche : beige + trait */}
        <Path
          d="M0 672 C30 700 40 740 80 775 C105 797 130 815 150 844 H0 Z"
          fill={colors.shapes.sand}
        />
        <Path
          d="M0 629 C25 640 45 680 52 719"
          stroke={colors.shapes.sand}
          strokeWidth={2}
          fill="none"
        />

        {/* Bas droite : bleu clair */}
        <Path
          d="M390 690 C360 710 335 745 315 790 C305 812 295 830 282 844 H390 Z"
          fill={colors.shapes.lightBlue}
        />
      </Svg>
    </View>
  );
}