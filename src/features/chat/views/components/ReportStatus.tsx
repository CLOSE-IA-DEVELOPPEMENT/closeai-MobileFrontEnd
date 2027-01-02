import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import type { MessageReport } from '../../models/chat.types';
import { formatTime } from '../../utils/groupByDate';

// État d'un signalement : en attente, ou réponse de l'administration.
// La réponse de l'IA reste affichée au-dessus : la correction s'ajoute, elle ne la remplace pas.
export function ReportStatus({ report }: { report: MessageReport }) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const handled = report.status === 'handled';
  const tone = handled ? colors.status.success : colors.status.progress;
  return (
    <View style={[styles.box, { backgroundColor: tone.background }]}>
      <View style={styles.titleRow}>
        <Ionicons name={handled ? 'checkmark-circle' : 'time-outline'} size={18} color={tone.text} />
        <AppText variant="caption" style={[styles.title, { color: tone.text }]}>
          {handled ? t.reports.handled : t.reports.pending}
        </AppText>
      </View>
      {handled && report.reply ? <AppText style={styles.reply}>{report.reply}</AppText> : null}
      {handled && report.handledAt ? (
        <AppText variant="caption" style={styles.date}>
          {t.reports.handledOn(formatTime(report.handledAt))}
        </AppText>
      ) : null}
    </View>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  box: { borderRadius: radius.sm, padding: spacing.sm, gap: spacing.xs },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { flexShrink: 1, fontWeight: '700' },
  reply: { textAlign: 'left', color: colors.textPrimary, fontSize: 14, lineHeight: 21 },
  date: { color: colors.textSecondary },
});
