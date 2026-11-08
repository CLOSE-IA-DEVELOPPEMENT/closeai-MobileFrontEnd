import { fr } from '@/i18n';
import { AppText, Screen } from '@/shared/ui';
import { colors, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import { DocumentList } from '../components/DocumentList';
import { FloatingButton } from '../components/FloatingButton';
import { ProcessingBanner } from '../components/ProcessingBanner';
import { PROCESSING_STATUSES } from '../constants';
import { useSpaceDetail } from '../hooks/useSpaceDetail';

type Props = { spaceId: string };

// Écran 4 : détail d'un espace et de ses documents.
export function SpaceDetailScreen({ spaceId }: Props) {
  const router = useRouter();
  const { space, documents, loading, error, importDocuments } = useSpaceDetail(spaceId);
  const [importing, setImporting] = useState(false);

  const processingCount = documents.filter((doc) => PROCESSING_STATUSES.includes(doc.status)).length;

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/home');
  };

  const handleImport = async () => {
    if (importing) return;
    setImporting(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        multiple: true,
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets) return;
      await importDocuments(result.assets);
    } catch {
      Alert.alert(fr.spaces.detail.importError);
    } finally {
      setImporting(false);
    }
  };

  return (
    <Screen background="shapes">
      <View style={styles.header}>
        <Pressable
          onPress={goBack}
          accessibilityRole="button"
          accessibilityLabel={fr.spaces.detail.back}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </Pressable>

        <View style={styles.titleBlock}>
          <AppText style={styles.title} numberOfLines={1}>
            {space?.name ?? ''}
          </AppText>
          {space && (
            <AppText variant="caption">
              {fr.spaces.documentsCount(space.documentCount)} · {fr.spaces.language[space.language]} ·{' '}
              {fr.spaces.visibility[space.visibility]}
            </AppText>
          )}
        </View>

        {/* Espace réservé pour garder le titre centré (le menu « ⋮ » n'est pas encore branché). */}
        <View style={styles.iconSpacer} />
      </View>

      {loading ? (
        <ActivityIndicator style={styles.loader} color={colors.primaryDark} />
      ) : !space ? (
        <View style={styles.notFound}>
          <AppText variant="body">{error ? fr.spaces.loadError : fr.spaces.notFound}</AppText>
        </View>
      ) : (
        <>
          {processingCount > 0 && <ProcessingBanner count={processingCount} />}
          <View style={styles.listArea}>
            <DocumentList documents={documents} />
          </View>
          <FloatingButton
            label={fr.spaces.detail.importAction}
            icon="add"
            onPress={handleImport}
            disabled={importing}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.textPrimary,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  iconSpacer: { width: 44, height: 44 },
  titleBlock: { flex: 1, alignItems: 'center', gap: 2 },
  title: { fontSize: 20, fontWeight: '700', color: colors.textPrimary, maxWidth: '100%' },
  pressed: { opacity: 0.8 },
  loader: { marginTop: spacing.xl },
  listArea: { flex: 1 },
  notFound: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
});
