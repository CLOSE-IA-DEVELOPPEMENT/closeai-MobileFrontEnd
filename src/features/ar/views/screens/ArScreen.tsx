import { Toast } from '@/features/chat/views/components/Toast';
import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ArMode } from '../../models/ar.types';
import { loadCamera } from '../../services/nativeModules';
import { findPlace } from '../../services/arService';
import { parseArPayload } from '../../utils/payload';
import { useArSession } from '../../viewmodels/useArSession';
import { OVERLAY } from '../components/ArOverlay';
import { CodeLayer } from '../components/CodeLayer';
import { GuideLayer } from '../components/GuideLayer';
import { ModeBar } from '../components/ModeBar';
import { ModelsLayer } from '../components/ModelsLayer';
import { PermissionGate } from '../components/PermissionGate';
import { ScanLayer } from '../components/ScanLayer';

const MODES: ArMode[] = ['scan', 'code', 'guide', 'model'];

export function ArScreen() {
  const cam = loadCamera();
  if (!cam) {
    return (
      <Shell>
        <PermissionGate kind="unavailable" />
      </Shell>
    );
  }
  return <Stage cam={cam} />;
}

function CloseButton() {
  const router = useRouter();
  const t = useStrings();
  const insets = useSafeAreaInsets();
  return (
    <Pressable
      onPress={() => router.back()}
      accessibilityRole="button"
      accessibilityLabel={t.ar.close}
      hitSlop={8}
      style={[styles.close, { top: insets.top + 8 }]}
    >
      <Ionicons name="close" size={22} color={OVERLAY.text} />
    </Pressable>
  );
}

function Shell({ children }: { children?: React.ReactNode }) {
  return (
    <View style={styles.root}>
      {children}
      <CloseButton />
    </View>
  );
}

function Stage({ cam }: { cam: NonNullable<ReturnType<typeof loadCamera>> }) {
  const t = useStrings();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ mode?: string }>();
  const initial = MODES.includes(params.mode as ArMode) ? (params.mode as ArMode) : 'scan';
  const session = useArSession(initial);
  const { mode, setMode, places, destination, arriveAt } = session;
  const [permission, requestPermission] = cam.useCameraPermissions();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cameraRef = useRef<any>(null);
  const [code, setCode] = useState<string | null>(null);
  const lastScan = useRef<{ value: string; at: number }>({ value: '', at: 0 });
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 2500);
  }, []);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const changeMode = (next: ArMode) => {
    setCode(null);
    setMode(next);
  };

  const onScanned = useCallback(({ data }: { data: string }) => {
    const now = Date.now();
    if (!data || (data === lastScan.current.value && now - lastScan.current.at < 2000)) return;
    lastScan.current = { value: data, at: now };
    if (mode !== 'guide') {
      setCode(data);
      return;
    }
    // Pendant le guidage, le code d'un lieu recale la position sans quitter l'écran.
    const payload = parseArPayload(data);
    const place = payload.type === 'place' ? findPlace(places, payload.code) : null;
    if (!place) {
      showToast(payload.type === 'place' ? t.ar.code.placeNotFound : t.ar.code.unknown);
      return;
    }
    showToast(place.id === destination?.id ? t.ar.guide.arrived : t.ar.code.youAreHere(place.name));
    arriveAt(place);
  }, [mode, places, destination?.id, arriveAt, showToast, t]);

  if (!permission) return <Shell />;
  if (!permission.granted) {
    return (
      <Shell>
        <PermissionGate kind={permission.canAskAgain ? 'ask' : 'denied'} onAllow={() => void requestPermission()} />
      </Shell>
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const CameraView = cam.CameraView as unknown as React.ComponentType<any>;
  // Le scan de QR n'écoute que tant qu'aucun code n'est affiché.
  const listening = (mode === 'code' && code === null) || mode === 'guide';

  return (
    <View style={styles.root}>
      <View style={styles.stage}>
        {mode !== 'model' ? (
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={listening ? onScanned : undefined}
          />
        ) : null}

        {mode === 'scan' ? (
          <ScanLayer
            camera={cameraRef}
            onToast={showToast}
            onChat={(q) => router.push({ pathname: '/conversations/[id]', params: { id: 'new', q } })}
          />
        ) : null}
        {mode === 'code' ? (
          <CodeLayer
            raw={code}
            places={session.places}
            onArrive={session.arriveAt}
            onGuide={() => changeMode('guide')}
            onReset={() => setCode(null)}
            onToast={showToast}
          />
        ) : null}
        {mode === 'guide' ? <GuideLayer session={session} onScanCode={() => changeMode('code')} /> : null}
        {mode === 'model' ? <ModelsLayer onToast={showToast} /> : null}

        <CloseButton />
        <View style={[styles.title, { top: insets.top + 18 }]} pointerEvents="none">
          <AppText variant="caption" style={styles.titleText}>
            {t.ar.title}
          </AppText>
        </View>
        <Toast message={toast} bottom={spacing.xl * 2} />
      </View>
      <ModeBar mode={mode} onChange={changeMode} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  stage: { flex: 1 },
  close: { position: 'absolute', left: spacing.md, width: 40, height: 40, borderRadius: 20, backgroundColor: OVERLAY.panel, alignItems: 'center', justifyContent: 'center', zIndex: 20 },
  title: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 10 },
  titleText: { color: OVERLAY.text, fontWeight: '700' },
});
