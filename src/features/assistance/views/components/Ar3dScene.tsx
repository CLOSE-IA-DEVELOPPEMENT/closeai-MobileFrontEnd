import { palette } from '@/themes';
import {
  ViroAmbientLight,
  ViroARScene,
  ViroARSceneNavigator,
  ViroFlexView,
  ViroMaterials,
  ViroNode,
  ViroPolyline,
  ViroSphere,
  ViroText,
  ViroTrackingStateConstants,
} from '@reactvision/react-viro';
import { useCallback, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { StyleSheet } from 'react-native';
import type { EquipmentStep } from '../../models/assistance.type';
import { choosePosition, type Position3D } from '../../utils/placement';

// Ce fichier charge ViroReact : il n'est importé que si le téléphone est compatible (voir Ar3dView).
export type Ar3dSceneHandle = { place: () => void };

type HitTest = Parameters<typeof choosePosition>;

type SceneData = {
  position: Position3D | null;
  heading: string;
  step: EquipmentStep | null;
  onAim: (...hit: HitTest) => void;
  onReady: (ready: boolean) => void;
};

type Props = {
  ref: Ref<Ar3dSceneHandle>;
  heading: string;
  step: EquipmentStep | null;
  onReady: (ready: boolean) => void;
  onPlaced: () => void;
  onUnavailable: () => void;
};

ViroMaterials.createMaterials({
  assistancePin: { lightingModel: 'Constant', diffuseColor: palette.orange },
  assistanceLine: { lightingModel: 'Constant', diffuseColor: palette.jaune },
  assistanceCard: { lightingModel: 'Constant', diffuseColor: palette.blancChaud },
  assistanceWarning: { lightingModel: 'Constant', diffuseColor: '#FDE7E4' },
});

export function Ar3dScene({ ref, heading, step, onReady, onPlaced, onUnavailable }: Props) {
  const [position, setPosition] = useState<Position3D | null>(null);
  const aim = useRef<HitTest | null>(null);

  const onAim = useCallback((...hit: HitTest) => {
    aim.current = hit;
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      place: () => {
        if (!aim.current) return;
        setPosition(choosePosition(...aim.current));
        onPlaced();
      },
    }),
    [onPlaced],
  );

  const data: SceneData = { position, heading, step, onAim, onReady };

  return (
    <ViroARSceneNavigator
      style={StyleSheet.absoluteFill}
      initialScene={{ scene: MarkerScene as unknown as () => React.JSX.Element }}
      viroAppProps={data}
      autofocus
      provider="none"
      onARSessionError={onUnavailable}
    />
  );
}

// Repère 3D : une bille posée sur l'objet, un fil, et la fiche de l'étape toujours tournée vers l'utilisateur.
function MarkerScene({ sceneNavigator }: { sceneNavigator: { viroAppProps: SceneData } }) {
  // ViroReact modifie « viroAppProps » sur place : une mise en cache du rendu garderait l'ancienne étape.
  'use no memo';
  const { position, heading, step, onAim, onReady } = sceneNavigator.viroAppProps;

  return (
    <ViroARScene
      onTrackingUpdated={(state) => onReady(state === ViroTrackingStateConstants.TRACKING_NORMAL)}
      onCameraARHitTest={({ hitTestResults, cameraOrientation }) => onAim(hitTestResults, cameraOrientation)}
    >
      <ViroAmbientLight color="#FFFFFF" />
      {position ? (
        <ViroNode key={position.join()} position={position} transformBehaviors={['billboardY']}>
          <ViroSphere radius={0.012} materials={['assistancePin']} />
          <ViroPolyline
            points={[
              [0, 0, 0],
              [0, 0.08, 0],
            ]}
            thickness={0.004}
            materials={['assistanceLine']}
          />
          {/* Dessinée à l'échelle d'un panneau de 2 m, puis réduite à environ 24 cm. */}
          <ViroNode position={[0, 0.15, 0]} scale={[0.12, 0.12, 0.12]}>
            <ViroFlexView style={styles.card} width={2} height={1.2} materials={['assistanceCard']}>
              <ViroText text={heading} style={styles.heading} width={1.8} height={0.2} textClipMode="ClipToBounds" />
              <ViroText text={step?.title ?? ''} style={styles.title} width={1.8} height={0.25} textClipMode="ClipToBounds" />
              <ViroText text={step?.instruction ?? ''} style={styles.text} width={1.8} height={0.6} textClipMode="ClipToBounds" />
            </ViroFlexView>
            {step?.warning ? (
              <ViroFlexView
                position={[0, -0.8, 0]}
                style={styles.card}
                width={2}
                height={0.36}
                materials={['assistanceWarning']}
              >
                <ViroText text={`! ${step.warning}`} style={styles.warning} width={1.8} height={0.3} textClipMode="ClipToBounds" />
              </ViroFlexView>
            ) : null}
          </ViroNode>
        </ViroNode>
      ) : null}
    </ViroARScene>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'column', alignItems: 'center', justifyContent: 'center' },
  heading: { fontSize: 11, color: palette.brunFonce, textAlign: 'left' },
  title: { fontSize: 15, fontWeight: 'bold', color: palette.bordeaux, textAlign: 'left' },
  text: { fontSize: 12, color: palette.encre, textAlign: 'left', textAlignVertical: 'top' },
  warning: { fontSize: 12, fontWeight: 'bold', color: '#B3261E', textAlign: 'left', textAlignVertical: 'center' },
});
