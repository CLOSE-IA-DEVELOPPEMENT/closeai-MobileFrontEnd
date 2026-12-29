import { CameraView } from 'expo-camera';
import { useIsFocused } from 'expo-router';
import { useState, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Equipment, EquipmentStep } from '../../models/assistance.type';
import type { Size } from '../../utils/anchor';
import { useMarkerTracking } from '../../viewmodels/useMarkerTracking';
import { ArMarker } from './ArMarker';

type Props = {
  cameraRef: RefObject<CameraView | null>;
  // Taille des photos : réduite, pour rester légère en mémoire et à l'envoi.
  pictureSize: string | undefined;
  onReady: () => void;
  equipment: Equipment | null;
  step: EquipmentStep | null;
  stepIndex: number;
  onCode: (data: string) => void;
};

// Image de la caméra et repère posé dessus. Le suivi reste ici : seul ce composant est redessiné
// à chaque image, pas tout l'écran.
export function ArCamera({ cameraRef, pictureSize, onReady, equipment, step, stepIndex, onCode }: Props) {
  // La caméra est coupée quand un autre écran (le document de preuve) est ouvert par-dessus.
  const isFocused = useIsFocused();
  const [view, setView] = useState<Size>({ width: 0, height: 0 });
  const { anchor, onBarcodeScanned } = useMarkerTracking({ equipmentId: equipment?.id ?? null, onCode });

  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={({ nativeEvent: { layout } }) => setView({ width: layout.width, height: layout.height })}
    >
      {isFocused ? (
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          pictureSize={pictureSize}
          onCameraReady={onReady}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={onBarcodeScanned}
        />
      ) : null}
      {isFocused && equipment && anchor && view.width > 0 ? (
        <ArMarker
          anchor={anchor}
          view={view}
          equipmentName={equipment.name}
          step={step}
          stepIndex={stepIndex}
          stepCount={equipment.steps.length}
        />
      ) : null}
    </View>
  );
}
