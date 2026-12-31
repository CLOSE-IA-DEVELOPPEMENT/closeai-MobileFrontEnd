import { useStrings } from '@/i18n';
import { AppDialog } from '@/shared/ui/AppDialog';
import type { Ionicons } from '@expo/vector-icons';
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';

type ConfirmOptions = {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  danger?: boolean;
};

type DialogContextValue = { confirm: (options: ConfirmOptions) => Promise<boolean> };

const DialogContext = createContext<DialogContextValue>({ confirm: async () => false });

// Demande de confirmation avec la fenêtre de la charte : `await confirm({...})` renvoie vrai ou faux.
export function DialogProvider({ children }: { children: ReactNode }) {
  const t = useStrings();
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((value: boolean) => void) | null>(null);

  const finish = useCallback((value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setOptions(null);
  }, []);

  const confirm = useCallback(
    (next: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        resolver.current?.(false);
        resolver.current = resolve;
        setOptions(next);
      }),
    [],
  );

  const value = useMemo(() => ({ confirm }), [confirm]);

  return (
    <DialogContext.Provider value={value}>
      {children}
      <AppDialog
        visible={options !== null}
        icon={options?.icon ?? 'help-circle-outline'}
        tone={options?.danger ? 'danger' : 'info'}
        title={options?.title ?? ''}
        message={options?.message ?? ''}
        onDismiss={() => finish(false)}
        actions={[
          { label: options?.cancelLabel ?? t.profile.cancel, variant: 'secondary', onPress: () => finish(false) },
          { label: options?.confirmLabel ?? '', variant: options?.danger ? 'danger' : 'primary', onPress: () => finish(true) },
        ]}
      />
    </DialogContext.Provider>
  );
}

export function useDialog(): DialogContextValue {
  return useContext(DialogContext);
}
