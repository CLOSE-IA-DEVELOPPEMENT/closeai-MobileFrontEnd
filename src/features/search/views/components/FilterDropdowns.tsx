import { BottomSheet, SheetRow } from '@/features/chat/views/components/BottomSheet';
import type { Space } from '@/features/spaces';
import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import type { FormatFilter, TypeFilter } from '../../viewmodels/useSearchViewModel';

type Props = {
  spaces: Space[];
  spaceId: string | null;
  onSpace: (id: string | null) => void;
  format: FormatFilter;
  onFormat: (value: FormatFilter) => void;
  type: TypeFilter;
  onType: (value: TypeFilter) => void;
};

type Open = 'space' | 'format' | 'type' | null;

// Trois filtres déroulants : espace, format (PDF et images) et type de contenu.
export function FilterDropdowns({ spaces, spaceId, onSpace, format, onFormat, type, onType }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);

  const spaceLabel = spaceId ? (spaces.find((s) => s.id === spaceId)?.name ?? t.search.filterAll) : t.search.filterAll;
  const chips: { key: Exclude<Open, null>; label: string; active: boolean; hint: string }[] = [
    { key: 'space', label: spaceLabel, active: spaceId !== null, hint: t.filters.chooseSpace },
    { key: 'format', label: t.filters.formats[format], active: format !== 'all', hint: t.filters.chooseFormat },
    { key: 'type', label: t.search.types[type], active: type !== 'all', hint: t.filters.chooseType },
  ];

  const check = (on: boolean) => (on ? <Ionicons name="checkmark" size={20} color={colors.primaryText} /> : undefined);

  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row}>
        {chips.map((chip) => (
          <Pressable
            key={chip.key}
            onPress={() => setOpen(chip.key)}
            accessibilityRole="button"
            accessibilityLabel={`${chip.hint} : ${chip.label}`}
            style={[styles.chip, chip.active && styles.chipOn]}
          >
            <AppText style={[styles.label, chip.active && styles.labelOn]} numberOfLines={1}>
              {chip.label}
            </AppText>
            <Ionicons name="chevron-down" size={14} color={chip.active ? colors.onPrimary : colors.textSecondary} />
          </Pressable>
        ))}
      </ScrollView>

      <BottomSheet visible={open === 'space'} title={t.filters.chooseSpace} onClose={close}>
        <SheetRow label={t.search.filterAll} onPress={() => { onSpace(null); close(); }}>{check(spaceId === null)}</SheetRow>
        {spaces.map((space) => (
          <SheetRow key={space.id} label={space.name} onPress={() => { onSpace(space.id); close(); }}>
            {check(spaceId === space.id)}
          </SheetRow>
        ))}
      </BottomSheet>

      <BottomSheet visible={open === 'format'} title={t.filters.chooseFormat} onClose={close}>
        {(['all', 'pdf', 'image'] as FormatFilter[]).map((value) => (
          <SheetRow key={value} label={t.filters.formats[value]} onPress={() => { onFormat(value); close(); }}>
            {check(format === value)}
          </SheetRow>
        ))}
      </BottomSheet>

      <BottomSheet visible={open === 'type'} title={t.filters.chooseType} onClose={close}>
        {(['all', 'documents', 'chats'] as TypeFilter[]).map((value) => (
          <SheetRow key={value} label={t.search.types[value]} onPress={() => { onType(value); close(); }}>
            {check(type === value)}
          </SheetRow>
        ))}
      </BottomSheet>
    </>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    scroll: { flexGrow: 0, flexShrink: 0 },
    row: { alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
    chip: {
      maxWidth: 200,
      minHeight: 36,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 14,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
    label: { fontSize: 13, color: colors.textPrimary, flexShrink: 1 },
    labelOn: { color: colors.onPrimary, fontWeight: '700' },
  });
