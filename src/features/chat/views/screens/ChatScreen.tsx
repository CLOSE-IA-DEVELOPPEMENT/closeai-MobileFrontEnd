import { ReferenceSheet, type Reference } from '@/features/references';
import { useStrings } from '@/i18n';
import { isApiConfigured } from '@/shared/api/httpClient';
import { routes } from '@/shared/navigation/routes';
import { AppText, RoundButton, Screen, ScreenHeader } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ChatMessage } from '../../models/chatState';
import { deleteConversation } from '../../services/conversationService';
import { copyToClipboard } from '../../services/clipboardService';
import type { ReportPayload } from '@/features/offline/models/offline.types';
import { newReport, reportMessage, saveMessage, unsaveMessage } from '../../services/messageActionService';
import type { MessageReport } from '../../models/chat.types';
import { isLocalId } from '../../utils/adoptServerIds';
import { speak, stopSpeaking } from '../../services/speechService';
import { toPlainText, toSpeechText } from '../../utils/messageSegments';
import { useChatLanguage, setChatLanguage } from '../../services/languageStore';
import { voiceLocaleFor } from '../../utils/languages';
import type { VoiceFailure } from '../../utils/voice';
import { useChatViewModel } from '../../viewmodels/useChatViewModel';
import { useToast } from '../../viewmodels/useToast';
import { ChatComposer } from '../components/ChatComposer';
import { LanguageSheet } from '../components/LanguageSheet';
import { ConversationOptionsSheet } from '../components/ConversationOptionsSheet';
import { MessageBubble } from '../components/MessageBubble';
import { OfflineBanner } from '../components/OfflineBanner';
import { OfflineScopePicker } from '../components/OfflineScopePicker';
import { ReportSheet } from '../components/ReportSheet';
import { RenameDialog } from '../components/RenameDialog';
import { ScopeChip } from '../components/ScopeChip';
import { SpacePickerSheet } from '../components/SpacePickerSheet';
import { Toast } from '../components/Toast';
import { isSameDay } from '../../utils/groupByDate';
import { DayDivider } from '../components/DayDivider';

type Props = { conversationId: string; initialSpaceId: string | null; initialQuestion?: string | null };

export function ChatScreen({ conversationId, initialSpaceId, initialQuestion = null }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const vm = useChatViewModel(conversationId, initialSpaceId);
  const toast = useToast();

  const [sheet, setSheet] = useState<'options' | 'rename' | 'space' | null>(null);
  const language = useChatLanguage();
  const [languageOpen, setLanguageOpen] = useState(false);
  const [markedSaved, setMarkedSaved] = useState<Set<string>>(new Set());
  const [markedUnsaved, setMarkedUnsaved] = useState<Set<string>>(new Set());
  const isSaved = (message: ChatMessage) =>
    markedSaved.has(message.id) || (message.saved === true && !markedUnsaved.has(message.id));

  // Signalements envoyés depuis cet écran, affichés sans attendre le prochain chargement.
  const [sentReports, setSentReports] = useState<Record<string, MessageReport>>({});
  const [reportTarget, setReportTarget] = useState<ChatMessage | null>(null);
  const [draft, setDraft] = useState<{ text: string; key: number } | null>(null);
  const [sheetReference, setSheetReference] = useState<Reference | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const stickToBottom = useRef(true);

  const openReference = useCallback(
    // La source s'ouvre en feuille sur le chat (pas de changement d'écran).
    (reference: Reference) => setSheetReference(reference),
    [],
  );

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    // L'utilisateur qui remonte lire garde sa position : pas de défilement automatique.
    stickToBottom.current = contentSize.height - (contentOffset.y + layoutMeasurement.height) < 80;
  };

  const handleSend = (text: string) => {
    stickToBottom.current = true;
    vm.send(text);
  };
  const onVoiceError = useCallback(
    (failure: VoiceFailure) => toast.show(t.chat.voice.errors[failure]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [toast.show],
  );

  // Question venue d'un scan ou d'un code QR : envoyée une seule fois à l'ouverture.
  const questionSent = useRef(false);
  useEffect(() => {
    if (!initialQuestion || questionSent.current || conversationId !== 'new') return;
    questionSent.current = true;
    vm.send(initialQuestion);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuestion, conversationId]);

  // La lecture s'arrête quand on quitte l'écran.
  useEffect(() => () => stopSpeaking(), []);

  // ---------- Actions sur une réponse ----------
  const withServerId = (message: ChatMessage, run: (id: string) => Promise<void>) => {
    if (isApiConfigured && isLocalId(message.id)) {
      toast.show(t.chat.toasts.notReady);
      return;
    }
    run(message.id).catch(() => toast.show(t.chat.toasts.actionFailed));
  };

  const toggleSpeak = (message: ChatMessage) => {
    if (speakingId === message.id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    const speech = toSpeechText(message.content);
    const started = speak(
      speech,
      () => setSpeakingId((current) => (current === message.id ? null : current)),
      voiceLocaleFor(language, speech),
    );
    if (started) setSpeakingId(message.id);
    else toast.show(t.chat.toasts.speechUnavailable);
  };

  const copy = async (message: ChatMessage) => {
    const copied = await copyToClipboard(toPlainText(message.content));
    toast.show(copied ? t.chat.toasts.copied : t.chat.toasts.copyUnavailable);
  };

  const share = async (message: ChatMessage) => {
    const sources = message.references
      .map((reference) => `[${reference.marker}] ${reference.documentName}${reference.page !== null ? `, p. ${reference.page}` : ''}`)
      .join('\n');
    try {
      await Share.share({ message: [toPlainText(message.content), sources].filter(Boolean).join('\n\n') });
    } catch {
      toast.show(t.chat.toasts.actionFailed);
    }
  };

  const toggleSave = (message: ChatMessage) =>
    withServerId(message, async (id) => {
      const was = isSaved(message);
      const result = was ? await unsaveMessage(id) : await saveMessage(id);
      const flip = (set: Set<string>, add: boolean) => {
        const next = new Set(set);
        if (add) next.add(message.id);
        else next.delete(message.id);
        return next;
      };
      setMarkedSaved((current) => flip(current, !was));
      setMarkedUnsaved((current) => flip(current, was));
      toast.show(result.queued ? t.chat.offlineActionLater : was ? t.chat.toasts.unsaved : t.chat.toasts.saved);
    });

  const reportOf = (message: ChatMessage) => message.report ?? sentReports[message.id] ?? null;

  const report = (message: ChatMessage) => {
    if (reportOf(message)) toast.show(t.reports.already);
    else setReportTarget(message);
  };

  const submitReport = (payload: ReportPayload) => {
    const target = reportTarget;
    setReportTarget(null);
    if (!target) return;
    withServerId(target, async (id) => {
      const result = await reportMessage(id, payload);
      setSentReports((current) => ({ ...current, [target.id]: newReport(payload) }));
      toast.show(result.queued ? t.report.queued : t.report.sent);
    });
  };

  // ---------- Conversation ----------
  const confirmDelete = () => {
    setSheet(null);
    Alert.alert(t.chat.deleteTitle, t.chat.deleteMessage, [
      { text: t.chat.sheet.cancel, style: 'cancel' },
      {
        text: t.chat.deleteConfirm,
        style: 'destructive',
        onPress: async () => {
          try {
            if (vm.conversationId) await deleteConversation(vm.conversationId);
            router.back();
          } catch {
            toast.show(t.chat.toasts.actionFailed);
          }
        },
      },
    ]);
  };

  const lastUserQuestion = [...vm.messages].reverse().find((message) => message.role === 'user')?.content ?? '';
  const lastIndex = vm.messages.length - 1;
  const hasConversation = vm.conversationId !== null;
  const isDraft = vm.messages.length === 0 && conversationId === 'new';

  return (
    <Screen edges={['left', 'right']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScreenHeader
          title={vm.title ?? t.chat.newConversation}
          compact
          onBack={() => router.back()}
          backLabel={t.chat.back}
          right={
            hasConversation ? (
              <RoundButton icon="ellipsis-horizontal" label={t.chat.options} onPress={() => setSheet('options')} />
            ) : undefined
          }
        />
        {vm.isOffline ? <OfflineBanner draft={isDraft} /> : null}
        {isDraft && vm.isOffline ? (
          <OfflineScopePicker selectedId={vm.scope.spaceId} onPick={(id, name) => void vm.changeSpace(id, name)} />
        ) : (
          <ScopeChip spaceName={vm.scope.spaceName} onPress={() => setSheet('space')} />
        )}

        <View style={styles.flex}>
          {vm.isLoadingHistory ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={colors.primaryText} />
            </View>
          ) : vm.historyError ? (
            <View style={styles.center} accessibilityRole="alert">
              <AppText style={styles.message}>
                {vm.historyError === 'network'
                  ? t.chat.historyErrors.network
                  : vm.historyError === 'not_found'
                    ? t.chat.historyErrors.not_found
                    : t.chat.historyErrors.other}
              </AppText>
              {vm.historyError !== 'not_found' ? (
                <Pressable onPress={vm.reloadHistory} accessibilityRole="button" style={styles.retry}>
                  <AppText variant="button" style={styles.retryText}>
                    {t.chat.retry}
                  </AppText>
                </Pressable>
              ) : null}
            </View>
          ) : vm.messages.length === 0 ? (
            <View style={styles.center}>
              <View style={styles.iconBox}>
                <Ionicons name="chatbubble-ellipses-outline" size={32} color={colors.primaryText} />
              </View>
              <AppText variant="title" style={styles.emptyTitle}>
                {t.chat.emptyChatTitle}
              </AppText>
              <AppText style={styles.message}>{t.chat.emptyChatMessage}</AppText>
            </View>
          ) : (
            <FlatList
              ref={listRef}
              data={vm.messages}
              keyExtractor={(item) => item.id}
              renderItem={({ item, index }) => (
                <View>
                  {index === 0 || !isSameDay(vm.messages[index - 1].createdAt, item.createdAt) ? (
                    <DayDivider iso={item.createdAt} />
                  ) : null}
                  <MessageBubble
                    message={{ ...item, report: reportOf(item) }}
                    isLast={index === lastIndex}
                    saved={isSaved(item)}
                    speaking={speakingId === item.id}
                    onSpeak={() => toggleSpeak(item)}
                    onOpenReference={openReference}
                    onRetry={vm.retry}
                    onRephrase={() => setDraft({ text: lastUserQuestion, key: Date.now() })}
                    onChangeSpace={() => setSheet('space')}
                    onCopy={() => void copy(item)}
                    onSave={() => toggleSave(item)}
                    onShare={() => void share(item)}
                    onReport={() => report(item)}
                  />
                </View>
              )}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
              maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
              ListHeaderComponent={
                vm.hasOlder ? (
                  <Pressable
                    onPress={vm.loadOlder}
                    disabled={vm.isLoadingOlder}
                    accessibilityRole="button"
                    style={styles.older}
                  >
                    {vm.isLoadingOlder ? (
                      <ActivityIndicator color={colors.primaryText} />
                    ) : (
                      <AppText variant="button" style={styles.olderText}>
                        {t.chat.loadOlder}
                      </AppText>
                    )}
                  </Pressable>
                ) : undefined
              }
              contentContainerStyle={styles.list}
              onScroll={onScroll}
              scrollEventThrottle={32}
              onContentSizeChange={() => {
                if (stickToBottom.current) listRef.current?.scrollToEnd({ animated: true });
              }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>

        <View style={{ paddingBottom: insets.bottom }}>
          <ChatComposer
            streaming={vm.isStreaming}
            onSend={handleSend}
            onStop={vm.stop}
            draft={draft}
            offline={vm.isOffline}
            onVoiceError={onVoiceError}
            language={language}
            onPressLanguage={() => setLanguageOpen(true)}
          />
        </View>
      </KeyboardAvoidingView>
      <ReferenceSheet
        reference={sheetReference}
        onClose={() => setSheetReference(null)}
        onOpenDocument={(reference) => {
          setSheetReference(null);
          router.push(
            routes.document({
              documentId: reference.documentId,
              spaceId: reference.spaceId,
              name: reference.documentName,
              kind: reference.kind,
              page: reference.page,
              version: reference.version || null,
              marker: reference.marker,
              excerpt: reference.excerpt,
            }),
          );
        }}
        onCopyExcerpt={async (reference) => {
          const copied = await copyToClipboard(reference.excerpt);
          toast.show(copied ? t.chat.toasts.excerptCopied : t.chat.toasts.copyUnavailable);
        }}
      />

      <ReportSheet visible={reportTarget !== null} onCancel={() => setReportTarget(null)} onSubmit={submitReport} />

      <Toast message={toast.message} bottom={insets.bottom + 150} />

      <LanguageSheet
        visible={languageOpen}
        selected={language}
        onClose={() => setLanguageOpen(false)}
        onSelect={(code) => {
          setChatLanguage(code);
          setLanguageOpen(false);
        }}
      />
      <ConversationOptionsSheet
        title={vm.title}
        visible={sheet === 'options'}
        onClose={() => setSheet(null)}
        onRename={() => setSheet('rename')}
        onChangeSpace={() => setSheet('space')}
        onDelete={confirmDelete}
      />
      <RenameDialog
        visible={sheet === 'rename'}
        initialTitle={vm.title ?? ''}
        onCancel={() => setSheet(null)}
        onConfirm={async (title) => {
          setSheet(null);
          toast.show((await vm.rename(title)) ? t.chat.toasts.renamed : t.chat.toasts.actionFailed);
        }}
      />
      <SpacePickerSheet
        visible={sheet === 'space'}
        currentSpaceId={vm.scope.spaceId}
        onClose={() => setSheet(null)}
        onPick={async (spaceId, spaceName) => {
          setSheet(null);
          toast.show((await vm.changeSpace(spaceId, spaceName)) ? t.chat.toasts.spaceChanged : t.chat.toasts.actionFailed);
        }}
      />
    </Screen>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  older: { alignSelf: 'center', minHeight: 40, paddingHorizontal: spacing.lg, justifyContent: 'center', marginBottom: spacing.md },
  olderText: { color: colors.primaryText, fontWeight: '700' },
  flex: { flex: 1 },
  list: { padding: spacing.md, paddingBottom: spacing.lg },
  separator: { height: spacing.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, gap: spacing.md },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.peach,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontSize: 20, textAlign: 'center' },
  message: { textAlign: 'center' },
  retry: {
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    justifyContent: 'center',
  },
  retryText: { color: colors.onAccent },
});
