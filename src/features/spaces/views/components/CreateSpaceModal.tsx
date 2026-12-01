import { fr } from '@/i18n';
import { AppText, Card } from '@/shared/ui';
import { colors, fontFamilyFor, radius, spacing } from '@/themes';
import { useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import type { NewSpaceInput, SpaceLanguage, SpaceVisibility } from '../../models/space.type';
import { SegmentedControl } from './SegmentedControl';

type Props = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (input: NewSpaceInput) => Promise<void>;
};

export function CreateSpaceModal({ visible, onClose, onSubmit }: Props) {
  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={fr.spaces.cancel} />
        <CreateSpaceForm onClose={onClose} onSubmit={onSubmit} />
      </KeyboardAvoidingView>
    </Modal>
  );
}

// Le React Native Modal ne monte ses enfants qu'à l'ouverture : chaque ouverture
// repart donc d'un formulaire vide, sans effet de réinitialisation.
function CreateSpaceForm({ onClose, onSubmit }: Omit<Props, 'visible'>) {
  const t = fr.spaces.create;
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [language, setLanguage] = useState<SpaceLanguage>('fr');
  const [visibility, setVisibility] = useState<SpaceVisibility>('school');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (submitting) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError(t.nameRequired);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        name: trimmedName,
        description: description.trim(),
        language,
        visibility,
      });
    } catch {
      setError(fr.spaces.saveError);
      setSubmitting(false);
    }
  };

  return (
    <Card style={styles.sheet}>
          <AppText style={styles.heading}>{t.title}</AppText>

          <Field label={t.name}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t.namePlaceholder}
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              maxLength={60}
              autoFocus
              returnKeyType="next"
            />
          </Field>

          <Field label={t.description}>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder={t.descriptionPlaceholder}
              placeholderTextColor={colors.textMuted}
              style={[styles.input, styles.multiline]}
              multiline
              maxLength={240}
            />
          </Field>

          <Field label={t.language}>
            <SegmentedControl<SpaceLanguage>
              value={language}
              onChange={setLanguage}
              options={[
                { value: 'fr', label: fr.spaces.language.fr },
                { value: 'en', label: fr.spaces.language.en },
              ]}
            />
          </Field>

          <Field label={t.visibility}>
            <SegmentedControl<SpaceVisibility>
              value={visibility}
              onChange={setVisibility}
              options={[
                { value: 'school', label: fr.spaces.visibility.school, icon: 'school-outline' },
                { value: 'private', label: fr.spaces.visibility.private, icon: 'lock-closed-outline' },
              ]}
            />
            <AppText variant="caption" style={styles.hint}>
              {t.visibilityHint[visibility]}
            </AppText>
          </Field>

          {error && (
            <AppText variant="caption" style={styles.error} accessibilityRole="alert">
              {error}
            </AppText>
          )}

          <View style={styles.actions}>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
            >
              <AppText variant="button" style={styles.secondaryText}>
                {fr.spaces.cancel}
              </AppText>
            </Pressable>
            <Pressable
              onPress={handleSubmit}
              disabled={submitting}
              accessibilityRole="button"
              accessibilityState={{ disabled: submitting, busy: submitting }}
              style={({ pressed }) => [
                styles.primary,
                pressed && styles.pressed,
                submitting && styles.disabled,
              ]}
            >
              <AppText variant="button" style={styles.primaryText}>
                {t.submit}
              </AppText>
            </Pressable>
          </View>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <AppText variant="caption" style={styles.label}>
        {label}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: colors.overlay,
  },
  sheet: { gap: spacing.md, paddingVertical: spacing.lg },
  heading: { fontSize: 20, fontWeight: '600', color: colors.primary },
  field: { gap: spacing.xs + 2 },
  label: { fontWeight: '600', color: colors.textPrimary },
  input: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: 15,
    fontFamily: fontFamilyFor('400'),
    color: colors.textPrimary,
  },
  multiline: { minHeight: 72, textAlignVertical: 'top' },
  hint: { textAlign: 'left', marginTop: 2 },
  error: { color: colors.danger, textAlign: 'left' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm, marginTop: spacing.xs },
  secondary: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2, borderRadius: radius.pill },
  secondaryText: { color: colors.link, fontWeight: '600' },
  primary: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  primaryText: { color: colors.white, fontWeight: '600' },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.6 },
});
