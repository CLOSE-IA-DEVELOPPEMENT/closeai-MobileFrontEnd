import { listLocalSpaces } from '@/features/offline/repositories/spaces';
import type { Space } from '@/features/spaces/models/space.type';
import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing, useThemedStyles, type ThemeColors } from '@/themes';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

type Props = {
  selectedId: string | null;
  onPick: (spaceId: string | null, spaceName: string | null) => void;
};

// Nouvelle conversation hors ligne : seuls les espaces synchronisés peuvent limiter les réponses.
export function OfflineScopePicker({ selectedId, onPick }: Props) {
  const t = useStrings();
  const styles = useThemedStyles(makeStyles);
  const [spaces, setSpaces] = useState<Space[]>([]);

  useEffect(() => {
    let alive = true;
    listLocalSpaces()
      .then((list) => alive && setSpaces(list))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  return (
    <View style={styles.box}>
      <AppText variant="caption" style={styles.title}>
        {t.chat.offlineScopeTitle}
      </AppText>
      <Row label={t.chat.offlineScopeAll} selected={selectedId === null} onPress={() => onPick(null, null)} />
      {spaces.map((space) => {
        const synced = space.availableOffline === true;
        return (
          <Row
            key={space.id}
            label={space.name}
            sub={synced ? t.chat.offlineScopeDocs(space.documentCount ?? 0) : t.chat.offlineScopeNotSynced}
            selected={selectedId === space.id}
            disabled={!synced}
            onPress={() => onPick(space.id, space.name)}
          />
        );
      })}
      <AppText variant="caption" style={styles.hint}>
        {t.chat.offlineScopeHint}
      </AppText>
    </View>
  );
}

function Row({
  label,
  sub,
  selected,
  disabled = false,
  onPress,
}: {
  label: string;
  sub?: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      style={[styles.row, disabled && styles.disabled]}
    >
      <View style={[styles.radio, selected && styles.radioOn]}>{selected ? <View style={styles.dot} /> : null}</View>
      <View style={styles.rowBody}>
        <AppText numberOfLines={1} style={styles.label}>
          {label}
        </AppText>
        {sub ? (
          <AppText variant="caption" style={styles.sub}>
            {sub}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  box: { marginHorizontal: spacing.md, marginTop: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 2 },
  title: { textAlign: 'left', color: colors.textSecondary, fontWeight: '700', marginBottom: 2 },
  row: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  disabled: { opacity: 0.5 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.primaryText },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  rowBody: { flex: 1 },
  label: { textAlign: 'left', fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  sub: { textAlign: 'left', color: colors.textSecondary },
  hint: { textAlign: 'left', color: colors.textSecondary, marginTop: spacing.xs },
});
