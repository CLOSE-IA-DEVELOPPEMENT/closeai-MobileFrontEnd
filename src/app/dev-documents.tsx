import { DocumentList } from '@/features/documents';
import { Screen } from '@/shared/ui';
import { Link } from 'expo-router';
import { View } from 'react-native';

export default function DevDocuments() {
  return (
    <Screen>
      <View style={{ padding: 16 }}>
        <Link href="/dev-import">+ Importer un document</Link>
      </View>
      <DocumentList spaceId="demo" />
    </Screen>
  );
}