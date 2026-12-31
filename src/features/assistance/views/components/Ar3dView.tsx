import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, palette, radius, spacing } from '@/themes';
import { useIsFocused } from 'expo-router';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import type { Equipment, EquipmentStep } from '../../models/assistance.type';
import type { Ar3dSceneHandle } from './Ar3dScene';
import { PanelButton } from './PanelButton';

// ViroReact n'est chargé qu'ici, à la demande.
const Ar3dScene = lazy(() => import('./Ar3dScene').then((module) => ({ default: module.Ar3dScene })));

type Props = {
  equipment: Equipment;
  step: EquipmentStep | null;
  stepIndex: number;
  onUnavailable: () => void;
};

// Laisse à la vue QR code (ou à la session précédente) le temps de libérer la caméra.
const CAMERA_RELEASE_MS = 700;

// Vue 3D sans marqueur : on vise un point de l'objet, on pose le repère, et il y reste quand on se déplace.
export function Ar3dView({ equipment, step, stepIndex, onUnavailable }: Props) {
  const isFocused = useIsFocused();
  return isFocused ? (
    <Session equipment={equipment} step={step} stepIndex={stepIndex} onUnavailable={onUnavailable} />
  ) : null;
}

function Session({ equipment, step, stepIndex, onUnavailable }: Props) {
  const t = useStrings();
  const scene = useRef<Ar3dSceneHandle>(null);
  const [isCameraFree, setIsCameraFree] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isPlaced, setIsPlaced] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsCameraFree(true), CAMERA_RELEASE_MS);
    return () => clearTimeout(timer);
  }, []);

  const count = equipment.steps.length;
  const heading = step ? `${equipment.name} · ${t.assistance.stepShort(stepIndex + 1, count)}` : equipment.name;

  return (
    <View style={StyleSheet.absoluteFill}>
      {isCameraFree ? (
        <Suspense fallback={null}>
          <Ar3dScene
            ref={scene}
            heading={heading}
            step={step}
            onReady={setIsReady}
            onPlaced={() => setIsPlaced(true)}
            onUnavailable={onUnavailable}
          />
        </Suspense>
      ) : null}

      <View style={styles.overlay} pointerEvents="box-none">
        <View style={styles.hint} accessibilityLiveRegion="polite">
          {isReady ? null : <ActivityIndicator size="small" color={palette.creme} />}
          <AppText style={styles.hintText}>
            {!isReady ? t.assistance.view3d.scanning : isPlaced ? t.assistance.view3d.placed : t.assistance.view3d.aim}
          </AppText>
        </View>
        {isReady ? <View style={styles.reticle} pointerEvents="none" /> : null}
        <View style={styles.action}>
          <PanelButton
            tone={isPlaced ? 'plain' : 'action'}
            icon="pin"
            label={isPlaced ? t.assistance.view3d.move : t.assistance.view3d.place}
            onPress={() => scene.current?.place()}
            disabled={!isReady}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'space-between', padding: spacing.md },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    // Laisse la place au bouton de changement de vue, en haut à droite.
    marginRight: 110,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(43, 17, 21, 0.7)',
  },
  hintText: { flexShrink: 1, fontSize: 12, lineHeight: 17, textAlign: 'left', color: colors.white },
  reticle: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 28,
    height: 28,
    // Centré exactement : c'est le point visé par la caméra.
    transform: [{ translateX: -14 }, { translateY: -14 }],
    borderRadius: 14,
    borderWidth: 3,
    borderColor: palette.jaune,
  },
  action: { flexDirection: 'row' },
});
