import { fr } from '@/i18n';
import { ScreenHeader } from '@/shared/ui';
import { colors, palette, radius, spacing } from '@/themes';
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAssistanceViewModel } from '../../viewmodels/useAssistanceViewModel';
import { useAssistantQuestion } from '../../viewmodels/useAssistantQuestion';
import { useCameraAccess } from '../../viewmodels/useCameraAccess';
import { ArCamera } from '../components/ArCamera';
import { AskPanel } from '../components/AskPanel';
import { CameraPermission } from '../components/CameraPermission';
import { PanelButton } from '../components/PanelButton';
import { SearchPanel } from '../components/SearchPanel';
import { StepPanel } from '../components/StepPanel';

type Props = { spaceId: string };

// Assistance en réalité augmentée : la caméra reconnaît l'équipement et affiche l'étape sur l'objet.
export function AssistanceScreen({ spaceId }: Props) {
  const insets = useSafeAreaInsets();
  const camera = useCameraAccess();
  const vm = useAssistanceViewModel(spaceId);
  const assistant = useAssistantQuestion(vm.equipment?.id ?? null, vm.step?.id ?? null);

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <ScreenHeader title={fr.assistance.title} onBack={vm.goBack} backLabel={fr.assistance.back} align="center" compact />

      <View style={styles.camera}>
        {camera.isGranted ? (
          <ArCamera equipment={vm.equipment} step={vm.step} stepIndex={vm.stepIndex} onCode={vm.onCode} />
        ) : camera.isReady ? (
          <CameraPermission canAskAgain={camera.canAskAgain} onAllow={camera.allow} />
        ) : null}
      </View>

      <View style={[styles.panel, { paddingBottom: insets.bottom + spacing.md }]}>
        {vm.state.status === 'ready' && assistant.isOpen ? (
          <AskPanel step={vm.step} assistant={assistant} onSource={vm.openProof} />
        ) : vm.state.status === 'ready' ? (
          <StepPanel
            equipment={vm.state.equipment}
            step={vm.step}
            stepIndex={vm.stepIndex}
            onPrevious={vm.previousStep}
            onNext={vm.nextStep}
            onProof={vm.openProof}
            onClose={vm.scanAgain}
          >
            <PanelButton icon="sparkles-outline" label={fr.assistance.ask.open} onPress={assistant.open} />
          </StepPanel>
        ) : (
          <SearchPanel
            loading={vm.state.status === 'loading'}
            notice={vm.state.status === 'searching' ? vm.state.notice : null}
            equipments={vm.equipments}
            onOpen={vm.open}
            onRetry={vm.scanAgain}
          />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.encre },
  camera: { flex: 1, overflow: 'hidden' },
  panel: {
    padding: spacing.md,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    backgroundColor: colors.background,
  },
});
