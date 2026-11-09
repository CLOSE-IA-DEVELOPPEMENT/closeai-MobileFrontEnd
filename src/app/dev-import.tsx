import { ImportDocumentScreen } from '@/features/documents';
import { ActionSheetProvider } from '@expo/react-native-action-sheet';

// Le fournisseur est ici seulement tant que _layout.tsx ne l'a pas encore.
export default function DevImport() {
  return (
    <ActionSheetProvider>
      <ImportDocumentScreen spaceId="demo" spaceName="Mathématiques 4ème année" />
    </ActionSheetProvider>
  );
}