import { logActivity } from '@/features/history/services/activityLog';
import { assistanceErrorKind, type Equipment } from '@/features/assistance/models/assistance.type';
import { getEquipment } from '@/features/assistance/services/assistanceService';
import { copyToClipboard } from '@/features/chat/services/clipboardService';
import { useStrings } from '@/i18n';
import { routes } from '@/shared/navigation/routes';
import { AppText } from '@/shared/ui';
import { radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import type { ArPlace } from '../../models/ar.types';
import { findPlace } from '../../services/arService';
import { parseArPayload } from '../../utils/payload';
import { OVERLAY, OverlayButton, OverlayPanel } from './ArOverlay';

type Props = {
  raw: string | null;
  places: ArPlace[];
  onArrive: (place: ArPlace) => void;
  onGuide: () => void;
  onReset: () => void;
  onToast: (message: string) => void;
};

// Mode « Code QR » : viseur, puis bulle d'information selon le contenu du code.
export function CodeLayer({ raw, places, onArrive, onGuide, onReset, onToast }: Props) {
  const t = useStrings();
  const router = useRouter();
  const payload = useMemo(() => (raw ? parseArPayload(raw) : null), [raw]);
  const place = payload?.type === 'place' ? findPlace(places, payload.code) : null;

  const equipmentId = payload?.type === 'equipment' ? payload.equipmentId : null;
  const [equipment, setEquipment] = useState<Equipment | null>(null);
  const [equipmentError, setEquipmentError] = useState<string | null>(null);

  // La fiche donne le nom à afficher et l'espace où l'ouvrir ; le serveur vérifie le droit d'accès.
  useEffect(() => {
    if (!equipmentId) return;
    let active = true;
    getEquipment(equipmentId)
      .then((found) => {
        if (!active) return;
        setEquipment(found);
        void logActivity({ kind: 'qr', title: found.name.slice(0, 80), subtitle: t.history.kinds.qr, target: { type: 'qr', payload: raw ?? '' } });
      })
      .catch((error) => {
        if (active) setEquipmentError(t.assistance.notices[assistanceErrorKind(error)]);
      });
    return () => {
      active = false;
      setEquipment(null);
      setEquipmentError(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [equipmentId]);

  // Une fois par code : position de l'élève et trace dans l'historique.
  useEffect(() => {
    if (!raw || !payload || payload.type === 'equipment') return;
    if (payload.type === 'place' && place) onArrive(place);
    const title =
      payload.type === 'place' ? (place?.name ?? payload.code) : payload.type === 'document' ? payload.name : payload.type === 'ask' ? payload.question : payload.type === 'link' ? payload.url : payload.text;
    void logActivity({ kind: 'qr', title: title.slice(0, 80), subtitle: t.history.kinds.qr, target: { type: 'qr', payload: raw } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw]);

  if (!raw || !payload) {
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={styles.reticleWrap}>
          <View style={styles.reticle}>
            {(['tl', 'tr', 'bl', 'br'] as const).map((corner) => (
              <View key={corner} style={[styles.corner, styles[corner]]} />
            ))}
          </View>
        </View>
        <View style={styles.hintWrap}>
          <OverlayPanel style={styles.hint}>
            <AppText variant="caption" style={styles.text}>
              {t.ar.code.hint}
            </AppText>
          </OverlayPanel>
        </View>
      </View>
    );
  }

  const openLink = (url: string) => void Linking.openURL(url).catch(() => onToast(t.ar.code.unknown));

  let icon: keyof typeof Ionicons.glyphMap = 'help-circle-outline';
  let title: string = t.ar.code.unknown;
  let body: string | null = t.ar.code.unknownMessage;
  let actions: React.ReactNode = null;

  if (payload.type === 'place') {
    icon = 'location';
    if (place) {
      title = t.ar.code.youAreHere(place.name);
      body = [t.ar.code.placeFloor(place.floor), place.description].filter(Boolean).join(' · ');
      actions = <OverlayButton label={t.ar.code.guide} icon="navigate-outline" onPress={onGuide} />;
    } else {
      title = t.ar.code.placeNotFound;
      body = payload.code;
    }
  } else if (payload.type === 'document') {
    icon = 'document-text-outline';
    title = payload.name;
    body = null;
    actions = (
      <OverlayButton
        label={t.ar.code.openDocument}
        icon="open-outline"
        onPress={() =>
          router.push(routes.document({ documentId: payload.documentId, spaceId: payload.spaceId, name: payload.name, kind: payload.kind, page: null, version: null }))
        }
      />
    );
  } else if (payload.type === 'ask') {
    icon = 'chatbubble-ellipses-outline';
    title = payload.question;
    body = null;
    actions = (
      <OverlayButton
        label={t.ar.code.askQuestion}
        icon="send"
        onPress={() => router.push({ pathname: '/conversations/[id]', params: { id: 'new', q: payload.question, ...(payload.spaceId ? { spaceId: payload.spaceId } : {}) } })}
      />
    );
  } else if (payload.type === 'equipment') {
    icon = equipmentError ? 'alert-circle-outline' : 'construct-outline';
    title = equipment?.name ?? equipmentError ?? t.assistance.loading;
    body = equipment ? [equipment.location, equipment.description].filter(Boolean).join(' · ') || null : null;
    actions = equipment ? (
      <OverlayButton
        label={t.ar.code.openEquipment}
        icon="open-outline"
        onPress={() => router.push(routes.assistance(equipment.spaceId, equipment.id))}
      />
    ) : null;
  } else if (payload.type === 'link') {
    icon = 'link-outline';
    title = payload.url;
    body = null;
    actions = <OverlayButton label={t.ar.code.openLink} icon="open-outline" onPress={() => openLink(payload.url)} />;
  } else {
    icon = 'text-outline';
    title = payload.text.slice(0, 240);
    body = null;
    actions = (
      <OverlayButton
        label={t.ar.code.copy}
        icon="copy-outline"
        variant="ghost"
        onPress={async () => {
          if (await copyToClipboard(payload.text)) onToast(t.ar.code.copied);
        }}
      />
    );
  }

  return (
    <View style={styles.bubbleWrap} pointerEvents="box-none">
      <OverlayPanel style={styles.bubble}>
        <View style={styles.bubbleHead}>
          <View style={styles.bubbleIcon}>
            <Ionicons name={icon} size={22} color="#1A1014" />
          </View>
          <View style={styles.flex}>
            <AppText style={styles.bubbleTitle} numberOfLines={3}>
              {title}
            </AppText>
            {body ? (
              <AppText variant="caption" style={styles.bubbleBody}>
                {body}
              </AppText>
            ) : null}
          </View>
        </View>
        <View style={styles.row}>
          {actions}
          <OverlayButton label={t.ar.code.scanAgain} icon="scan-outline" variant="ghost" onPress={onReset} />
        </View>
      </OverlayPanel>
    </View>
  );
}

const SIZE = 230;
const CORNER = 32;
const styles = StyleSheet.create({
  reticleWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  reticle: { width: SIZE, height: SIZE },
  corner: { position: 'absolute', width: CORNER, height: CORNER, borderColor: OVERLAY.accent },
  tl: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 14 },
  tr: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 14 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 14 },
  br: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 14 },
  hintWrap: { position: 'absolute', left: 0, right: 0, bottom: spacing.lg, alignItems: 'center' },
  hint: { paddingVertical: 8, paddingHorizontal: 16 },
  text: { color: OVERLAY.text, textAlign: 'center' },
  bubbleWrap: { position: 'absolute', left: spacing.md, right: spacing.md, bottom: spacing.md },
  bubble: { gap: spacing.md },
  bubbleHead: { flexDirection: 'row', gap: spacing.sm + 4, alignItems: 'flex-start' },
  bubbleIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: OVERLAY.accent, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, gap: 2 },
  bubbleTitle: { color: OVERLAY.text, textAlign: 'left', fontWeight: '700', fontSize: 15 },
  bubbleBody: { color: OVERLAY.muted, textAlign: 'left' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, borderRadius: radius.pill },
});
