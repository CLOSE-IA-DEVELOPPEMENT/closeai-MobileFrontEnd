import { copyToClipboard } from '@/features/chat/services/clipboardService';
import { logActivity } from '@/features/history/services/activityLog';
import { useConnectionStatus } from '@/features/connection';
import { getLocale, useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ScanResult } from '../../models/ar.types';
import { analyzeScan, ArScanError } from '../../services/arService';
import { OVERLAY, OverlayButton, OverlayPanel } from './ArOverlay';
import { HighlightedPhoto } from './HighlightedPhoto';
import { ScanResultPanel } from './ScanResultPanel';

type Camera = { takePictureAsync: (options?: { quality?: number }) => Promise<{ uri: string; width: number; height: number }> };

type Phase =
  | { name: 'live' }
  | { name: 'analyzing'; uri: string }
  | { name: 'result'; uri: string; result: ScanResult; asking: boolean }
  | { name: 'error'; uri: string; message: string };

type Props = {
  camera: React.RefObject<Camera | null>;
  onChat: (question: string) => void;
  onToast: (message: string) => void;
};

// Mode « Document » : photo, lecture du texte, résumé et dates surlignées sur la photo.
export function ScanLayer({ camera, onChat, onToast }: Props) {
  const t = useStrings();
  const insets = useSafeAreaInsets();
  const connection = useConnectionStatus();
  const [phase, setPhase] = useState<Phase>({ name: 'live' });
  const [capturing, setCapturing] = useState(false);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  const messageFor = (error: unknown): string => {
    if (error instanceof ArScanError && error.kind === 'network') return t.ar.scan.errorNetwork;
    return t.ar.scan.errorServer;
  };

  const analyze = useCallback(
    async (uri: string, question?: string) => {
      abort.current?.abort();
      const controller = new AbortController();
      abort.current = controller;
      try {
        const result = await analyzeScan(uri, { question, language: getLocale() === 'en' ? 'en' : 'fr', signal: controller.signal });
        if (controller.signal.aborted) return;
        setPhase({ name: 'result', uri, result, asking: false });
        const title = (result.summary || result.text).replace(/\s+/g, ' ').slice(0, 70);
        if (!question && title) {
          void logActivity({
            kind: 'scan',
            title,
            subtitle: result.dates[0] ?? null,
            target: { type: 'scan', summary: result.summary || result.text.slice(0, 400), keyPoints: result.keyPoints, dates: result.dates },
          });
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        setPhase({ name: 'error', uri, message: messageFor(error) });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t],
  );

  const capture = async () => {
    if (capturing || !camera.current) return;
    if (connection === 'offline') {
      onToast(t.ar.scan.offline);
      return;
    }
    setCapturing(true);
    try {
      const photo = await camera.current.takePictureAsync({ quality: 0.7 });
      setPhase({ name: 'analyzing', uri: photo.uri });
      void analyze(photo.uri);
    } catch {
      onToast(t.ar.scan.errorCapture);
    } finally {
      setCapturing(false);
    }
  };

  const ask = (question: string) => {
    if (phase.name !== 'result') return;
    setPhase({ ...phase, asking: true });
    const { uri } = phase;
    void analyze(uri, question);
  };

  const copy = async () => {
    if (phase.name !== 'result') return;
    const ok = await copyToClipboard(phase.result.text);
    if (ok) onToast(t.ar.scan.copied);
  };

  const chat = () => {
    if (phase.name !== 'result') return;
    const { result } = phase;
    const body = [result.summary, ...result.keyPoints.slice(0, 3)].filter(Boolean).join(' ').slice(0, 480) || result.text.slice(0, 480);
    onChat(t.ar.scan.chatQuestion(body));
  };

  if (phase.name === 'live') {
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <View style={styles.frameWrap} pointerEvents="none">
          <View style={styles.frame}>
            {(['tl', 'tr', 'bl', 'br'] as const).map((corner) => (
              <View key={corner} style={[styles.corner, styles[corner]]} />
            ))}
          </View>
        </View>
        <View style={[styles.bottom, { paddingBottom: spacing.md }]} pointerEvents="box-none">
          <OverlayPanel style={styles.hint}>
            <AppText variant="caption" style={styles.hintText}>
              {t.ar.scan.hint}
            </AppText>
          </OverlayPanel>
          <Pressable onPress={() => void capture()} disabled={capturing} accessibilityRole="button" accessibilityLabel={t.ar.scan.capture} style={styles.shutterOuter}>
            {capturing ? <ActivityIndicator color={OVERLAY.panelSolid} /> : <View style={styles.shutterInner} />}
          </Pressable>
        </View>
      </View>
    );
  }

  if (phase.name === 'analyzing') {
    return (
      <View style={[StyleSheet.absoluteFill, styles.solid]}>
        <HighlightedPhoto uri={phase.uri} imageSize={{ width: 0, height: 0 }} highlights={[]} labels={{ date: '', time: '', contact: '' }} />
        <View style={styles.centerOverlay} pointerEvents="none">
          <OverlayPanel style={styles.analyzing}>
            <ActivityIndicator color={OVERLAY.accent} size="large" />
            <AppText style={styles.hintText}>{t.ar.scan.analyzing}</AppText>
          </OverlayPanel>
        </View>
      </View>
    );
  }

  if (phase.name === 'error') {
    return (
      <View style={[StyleSheet.absoluteFill, styles.solid]}>
        <HighlightedPhoto uri={phase.uri} imageSize={{ width: 0, height: 0 }} highlights={[]} labels={{ date: '', time: '', contact: '' }} />
        <View style={styles.centerOverlay}>
          <OverlayPanel style={styles.analyzing}>
            <Ionicons name="alert-circle-outline" size={32} color={OVERLAY.accent} />
            <AppText style={styles.hintText}>{phase.message}</AppText>
            <View style={styles.row}>
              <OverlayButton label={t.ar.scan.retake} icon="camera-outline" variant="ghost" onPress={() => setPhase({ name: 'live' })} />
              <OverlayButton label={t.history.retry} icon="refresh" onPress={() => { setPhase({ name: 'analyzing', uri: phase.uri }); void analyze(phase.uri); }} />
            </View>
          </OverlayPanel>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[StyleSheet.absoluteFill, styles.solid]}>
      <View style={[styles.photo, { paddingTop: insets.top + 56 }]}>
        <HighlightedPhoto
          uri={phase.uri}
          imageSize={phase.result.image}
          highlights={phase.result.highlights}
          labels={{ date: t.ar.scan.highlightDate, time: t.ar.scan.highlightTime, contact: t.ar.scan.highlightContact }}
        />
      </View>
      <View style={styles.panel}>
        <ScanResultPanel result={phase.result} asking={phase.asking} onAsk={ask} onCopy={() => void copy()} onChat={chat} onRetake={() => setPhase({ name: 'live' })} />
      </View>
    </KeyboardAvoidingView>
  );
}

const CORNER = 28;
const styles = StyleSheet.create({
  solid: { backgroundColor: '#000' },
  frameWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  frame: { width: '78%', aspectRatio: 0.72 },
  corner: { position: 'absolute', width: CORNER, height: CORNER, borderColor: OVERLAY.accent },
  tl: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 10 },
  tr: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 10 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 10 },
  br: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 10 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', gap: spacing.md },
  hint: { paddingVertical: 8, paddingHorizontal: 16 },
  hintText: { color: OVERLAY.text, textAlign: 'center' },
  shutterOuter: { width: 74, height: 74, borderRadius: 37, backgroundColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#FFFFFF' },
  centerOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  analyzing: { alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xl },
  row: { flexDirection: 'row', gap: 8 },
  photo: { flex: 0.42 },
  panel: { flex: 0.58 },
});
