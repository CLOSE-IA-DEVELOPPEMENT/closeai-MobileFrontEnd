import { Toast } from '@/features/chat/views/components/Toast';
import { useStrings } from '@/i18n';
import { useTheme } from '@/themes';
import { useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getSyncSnapshot, subscribeSync } from '../../services/syncEngine';

// Message bref « Synchronisation terminée » (réglage Paramètres > Notifications).
export function SyncDoneToast() {
  const t = useStrings();
  const insets = useSafeAreaInsets();
  const { appearance } = useTheme();
  const enabled = useRef(appearance.notifySync);
  const [message, setMessage] = useState<string | null>(null);
  enabled.current = appearance.notifySync;

  useEffect(() => {
    let previous = getSyncSnapshot().phase;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const stop = subscribeSync(() => {
      const phase = getSyncSnapshot().phase;
      if (phase === 'done' && previous !== 'done' && enabled.current) {
        setMessage(t.settings.syncDoneToast);
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => setMessage(null), 2600);
      }
      previous = phase;
    });
    return () => {
      stop();
      if (timer) clearTimeout(timer);
    };
  }, [t]);

  return <Toast message={message} bottom={insets.bottom + 96} />;
}
