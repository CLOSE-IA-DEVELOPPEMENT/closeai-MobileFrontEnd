import { type ReactNode, createContext, useCallback, useContext, useMemo, useState } from 'react';
import { MenuDrawer } from '../views/components/MenuDrawer';

type DrawerContextValue = {
  open: () => void;
  close: () => void;
};

const DrawerContext = createContext<DrawerContextValue | null>(null);


export function DrawerProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  const open = useCallback(() => setVisible(true), []);
  const close = useCallback(() => setVisible(false), []);
  const value = useMemo(() => ({ open, close }), [open, close]);

  return (
    <DrawerContext.Provider value={value}>
      {children}
      <MenuDrawer visible={visible} onClose={close} />
    </DrawerContext.Provider>
  );
}

export function useDrawer(): DrawerContextValue {
  const context = useContext(DrawerContext);
  if (!context) throw new Error('useDrawer doit être utilisé dans un DrawerProvider.');
  return context;
}