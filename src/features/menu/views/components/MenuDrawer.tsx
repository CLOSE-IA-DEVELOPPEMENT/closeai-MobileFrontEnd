import { useConfirmSignOut } from '@/features/auth';
import { useStrings } from '@/i18n';
import { softShadow, useThemedStyles, type ThemeColors } from '@/themes';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { MenuItem } from '../../models/menu.types';
import { MenuContent } from './MenuContent';

const OPEN_MS = 240;
const CLOSE_MS = 200;

type Props = { visible: boolean; onClose: () => void };



export function MenuDrawer({ visible, onClose }: Props) {
  const t = useStrings();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const confirmSignOut = useConfirmSignOut();
  const { width } = useWindowDimensions();
  const drawerWidth = Math.min(width * 0.82, 340);

  const progress = useRef(new Animated.Value(0)).current;
  const mountedRef = useRef(false);
  const afterClose = useRef<(() => void) | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (visible) {
      mountedRef.current = true;
      setMounted(true);
      Animated.timing(progress, {
        toValue: 1,
        duration: OPEN_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
      return;
    }
    if (!mountedRef.current) return;
    Animated.timing(progress, {
      toValue: 0,
      duration: CLOSE_MS,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished) return;
      mountedRef.current = false;
      setMounted(false);
      const action = afterClose.current;
      afterClose.current = null;
      action?.();
    });
  }, [visible, progress]);

  const handleSelect = useCallback(
    (item: MenuItem) => {
      if (!item.active) afterClose.current = () => router.navigate(item.href);
      onClose();
    },
    [router, onClose],
  );

  const handleSignOut = useCallback(() => {
    afterClose.current = confirmSignOut;
    onClose();
  }, [confirmSignOut, onClose]);

  if (!mounted) return null;

  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.root} accessibilityViewIsModal>
        <Animated.View style={[styles.scrim, { opacity: progress }]}>
          <Pressable
            style={styles.fill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t.menu.close}
          />
        </Animated.View>
        <Animated.View
          style={[
            styles.drawer,
            {
              width: drawerWidth,
              transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-drawerWidth, 0] }) }],
            },
          ]}
        >
          <MenuContent onSelect={handleSelect} onClose={onClose} onSignOut={handleSignOut} />
        </Animated.View>
      </View>
    </Modal>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  root: { flex: 1 },
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  scrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.overlay },
  drawer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderTopRightRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
    backgroundColor: colors.backgroundLight,
    ...softShadow,
  },
});
