import { useStrings } from '@/i18n';
import { AppText, ScreenHeader } from '@/shared/ui';
import { colors, palette, radius, spacing } from '@/themes';
import { useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatDateTime } from '../../utils/formatDateTime';
import { useAr3d } from '../../viewmodels/useAr3d';
import { useAssistanceViewModel } from '../../viewmodels/useAssistanceViewModel';
import { useAssistantQuestion } from '../../viewmodels/useAssistantQuestion';
import { useCameraAccess } from '../../viewmodels/useCameraAccess';
import { useIntervention } from '../../viewmodels/useIntervention';
import { usePhotoCapture } from '../../viewmodels/usePhotoCapture';
import { Ar3dView } from '../components/Ar3dView';
import { ArCamera } from '../components/ArCamera';
import { AskPanel } from '../components/AskPanel';
import { CameraPermission } from '../components/CameraPermission';
import { FinishPanel } from '../components/FinishPanel';
import { PanelButton } from '../components/PanelButton';
import { PhotoAnnotator } from '../components/PhotoAnnotator';
import { SearchPanel } from '../components/SearchPanel';
import { StepPanel } from '../components/StepPanel';

// equipmentId : équipement déjà reconnu par le scanner AR, ouvert tout de suite.
type Props = { spaceId: string; equipmentId?: string };

const ignoreCode = () => undefined;

// Assistance en réalité augmentée : la caméra reconnaît l'équipement et affiche l'étape sur l'objet.
export function AssistanceScreen({ spaceId, equipmentId }: Props) {
  const t = useStrings();
  const insets = useSafeAreaInsets();
  const camera = useCameraAccess();
  const vm = useAssistanceViewModel(spaceId, equipmentId);
  const assistant = useAssistantQuestion(vm.equipment?.id ?? null, vm.step?.id ?? null);
  const work = useIntervention(vm.equipment?.id ?? null);
  const picture = usePhotoCapture();
  const view3d = useAr3d(vm.equipment?.id ?? null);
  const [isFinishing, setIsFinishing] = useState(false);

  const { equipment, step } = vm;
  const stepId = step?.id ?? null;
  const problem = work.error ?? (picture.hasFailed ? 'photo' : null);
  const labels = t.assistance.intervention;

  // Pendant une intervention ou une question, un autre QR code ne change pas l'équipement par surprise.
  const isLocked = work.isOpen || assistant.isOpen;

  const confirm = async () => {
    if (stepId && (await work.confirm(stepId))) vm.nextStep();
  };

  const finish = async (note: string) => {
    if (await work.finish(note)) setIsFinishing(false);
  };

  const leaveEquipment = () => {
    setIsFinishing(false);
    vm.scanAgain();
  };

  if (equipment && picture.photo) {
    return (
      <View style={[styles.root, { paddingBottom: insets.bottom }]}>
        <ScreenHeader title={t.assistance.annotate.title} align="center" compact />
        <PhotoAnnotator
          photo={picture.photo}
          caption={[equipment.name, step?.title, formatDateTime(new Date())].filter(Boolean).join(' · ')}
          saving={work.busy === 'photo'}
          error={problem ? t.assistance.notices[problem] : null}
          onCancel={picture.discard}
          onSave={(base64) => void picture.submit(base64, (uri) => work.sendPhoto(uri, stepId))}
          onExportError={picture.fail}
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <ScreenHeader title={t.assistance.title} onBack={vm.goBack} backLabel={t.assistance.back} align="center" compact />

      <View style={styles.camera}>
        {camera.isGranted && equipment && view3d.isActive ? (
          <Ar3dView
            equipment={equipment}
            step={step}
            stepIndex={vm.stepIndex}
            onUnavailable={view3d.onUnavailable}
          />
        ) : camera.isGranted ? (
          <ArCamera
            cameraRef={picture.cameraRef}
            pictureSize={picture.pictureSize}
            onReady={picture.onReady}
            equipment={equipment}
            step={step}
            stepIndex={vm.stepIndex}
            onCode={isLocked ? ignoreCode : vm.onCode}
          />
        ) : camera.isReady ? (
          <CameraPermission canAskAgain={camera.canAskAgain} onAllow={camera.allow} />
        ) : null}
        {camera.isGranted && view3d.isAvailable ? (
          <View style={styles.viewSwitch}>
            <PanelButton
              icon={view3d.isActive ? 'qr-code-outline' : 'cube-outline'}
              label={view3d.isActive ? t.assistance.view3d.close : t.assistance.view3d.open}
              onPress={view3d.toggle}
            />
          </View>
        ) : null}
      </View>

      <View style={[styles.panel, { paddingBottom: insets.bottom + spacing.md }]}>
        {!equipment ? (
          <SearchPanel
            loading={vm.state.status === 'loading'}
            notice={vm.state.status === 'searching' ? vm.state.notice : null}
            equipments={vm.equipments}
            onOpen={vm.open}
            onRetry={vm.scanAgain}
          />
        ) : work.isDone ? (
          <>
            <AppText style={styles.saved} accessibilityLiveRegion="polite">
              {labels.saved}
            </AppText>
            <View style={styles.buttons}>
              <PanelButton icon="time-outline" label={labels.history} onPress={vm.openHistory} />
              <PanelButton tone="action" icon="qr-code-outline" label={labels.scanOther} onPress={leaveEquipment} />
            </View>
          </>
        ) : isFinishing ? (
          <FinishPanel
            done={work.intervention?.confirmedSteps.length ?? 0}
            total={vm.stepCount}
            saving={work.busy === 'finish'}
            onCancel={() => setIsFinishing(false)}
            onFinish={(note) => void finish(note)}
          />
        ) : assistant.isOpen ? (
          <AskPanel step={step} assistant={assistant} onSource={vm.openProof} />
        ) : (
          <StepPanel
            equipment={equipment}
            step={step}
            stepIndex={vm.stepIndex}
            confirmed={work.isConfirmed(step?.id)}
            onPrevious={vm.previousStep}
            onNext={vm.nextStep}
            onProof={vm.openProof}
            onClose={leaveEquipment}
          >
            <PanelButton icon="sparkles-outline" label={t.assistance.ask.open} onPress={assistant.open} />
            {work.isOpen ? (
              <>
                {stepId && !work.isConfirmed(stepId) ? (
                  <PanelButton
                    tone="action"
                    icon="checkmark"
                    label={labels.confirm}
                    onPress={() => void confirm()}
                    loading={work.busy === 'confirm'}
                  />
                ) : null}
                <PanelButton
                  icon="camera-outline"
                  label={labels.photo}
                  onPress={() => void picture.capture()}
                  loading={picture.isCapturing}
                  disabled={!camera.isGranted || view3d.isActive}
                />
                <PanelButton icon="flag-outline" label={labels.finish} onPress={() => setIsFinishing(true)} />
              </>
            ) : (
              <PanelButton
                tone="action"
                icon="construct-outline"
                label={labels.start}
                onPress={() => void work.start()}
                loading={work.busy === 'start'}
              />
            )}
          </StepPanel>
        )}
        {equipment && problem ? (
          <AppText style={styles.problem} accessibilityRole="alert">
            {t.assistance.notices[problem]}
          </AppText>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.encre },
  camera: { flex: 1, overflow: 'hidden' },
  viewSwitch: { position: 'absolute', top: spacing.sm, right: spacing.sm },
  panel: {
    gap: spacing.sm + 4,
    padding: spacing.md,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    backgroundColor: colors.background,
  },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  saved: { fontWeight: '600', color: colors.success },
  problem: { color: colors.danger },
});
