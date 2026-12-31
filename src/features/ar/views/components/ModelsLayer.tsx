import { useConnectionStatus } from '@/features/connection';
import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { MODELS_3D } from '../../data/models3d';
import { openModelInAr } from '../../services/arService';

// Mode « Objets 3D » : liste d'objets à poser dans la pièce avec la caméra (ARCore).
export function ModelsLayer({ onToast }: { onToast: (message: string) => void }) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const offline = useConnectionStatus() === 'offline';

  const open = async (index: number) => {
    const model = MODELS_3D[index];
    if (offline) {
      onToast(t.ar.model.needsInternet);
      return;
    }
    const outcome = await openModelInAr(model, t.ar.model.items[model.key].name);
    if (outcome === 'unsupported') onToast(t.ar.model.androidOnly);
    if (outcome === 'failed') onToast(t.ar.model.openError);
  };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.intro}>
          <Ionicons name="cube-outline" size={26} color={colors.primaryText} />
          <AppText style={styles.introText}>{t.ar.model.hint}</AppText>
        </View>
        {Platform.OS !== 'android' ? <AppText variant="caption" style={styles.note}>{t.ar.model.androidOnly}</AppText> : null}
        {MODELS_3D.map((model, index) => {
          const info = t.ar.model.items[model.key];
          return (
            <View key={model.key} style={styles.card}>
              <View style={styles.head}>
                <View style={styles.icon}>
                  <Ionicons name={model.icon} size={26} color={colors.primaryText} />
                </View>
                <View style={styles.texts}>
                  <AppText style={styles.name}>{info.name}</AppText>
                  <AppText variant="caption" style={styles.desc}>
                    {info.description}
                  </AppText>
                </View>
              </View>
              <Pressable onPress={() => void open(index)} accessibilityRole="button" accessibilityLabel={`${t.ar.model.view} : ${info.name}`} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
                <Ionicons name="scan-outline" size={18} color={colors.onPrimary} />
                <AppText variant="button" style={styles.buttonText}>
                  {t.ar.model.view}
                </AppText>
              </Pressable>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    content: { padding: spacing.md, paddingTop: 76, gap: spacing.md, paddingBottom: spacing.xl },
    intro: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4 },
    introText: { flex: 1, color: colors.textPrimary, textAlign: 'left' },
    note: { color: colors.textSecondary, textAlign: 'left' },
    card: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, gap: spacing.md },
    head: { flexDirection: 'row', gap: spacing.sm + 4, alignItems: 'center' },
    icon: { width: 52, height: 52, borderRadius: 14, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
    texts: { flex: 1, gap: 2 },
    name: { color: colors.textPrimary, textAlign: 'left', fontWeight: '700', fontSize: 15 },
    desc: { color: colors.textSecondary, textAlign: 'left' },
    button: { minHeight: 46, borderRadius: radius.pill, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    pressed: { opacity: 0.85 },
    buttonText: { color: colors.onPrimary },
  });
