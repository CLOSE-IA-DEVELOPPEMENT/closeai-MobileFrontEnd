import { copyToClipboard } from '@/features/chat/services/clipboardService';
import { errorCodeFor, ErrorScreen } from '@/shared/ui';
import { router } from 'expo-router';

// Écran affiché quand un écran plante : code court à donner au support, retour à l'application.
export function RouteErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> | void }) {
  if (__DEV__) console.warn('[ErrorBoundary]', error);
  return (
    <ErrorScreen
      code={errorCodeFor(error)}
      onRetry={() => void retry()}
      onBack={() => {
        try {
          router.replace('/conversations');
        } catch {
          void retry();
        }
      }}
      onCopy={copyToClipboard}
    />
  );
}
