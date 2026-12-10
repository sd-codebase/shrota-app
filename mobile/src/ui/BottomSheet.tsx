import React, { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Keyboard, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color, motion, palette, radius, size, space } from '../theme';
import { Text } from './Text';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  /** Pinned under the scrolling content (Apply / Cancel buttons). */
  footer?: React.ReactNode;
  /** Largest share of the screen height the sheet may take (default 0.85). Content scrolls beyond it. */
  maxHeightRatio?: number;
}

/** Slide-up panel for choices and short flows (speed, sleep timer, purchase). Closes on scrim tap or back. */
export function BottomSheet({ visible, onClose, title, children, footer, maxHeightRatio = 0.85 }: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(0)).current;
  const height = Dimensions.get('window').height;
  const [keyboard, setKeyboard] = useState(0);

  // Android does not resize a Modal for the keyboard, so lift the sheet and shrink its scroll area by hand.
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      // Lift to the keyboard's top edge. Its reported height can leave out the nav bar area it covers.
      const toTop = Dimensions.get('screen').height - e.endCoordinates.screenY;
      setKeyboard(Math.max(e.endCoordinates.height, toTop) + space.sm);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(progress, { toValue: 1, duration: motion.sheet, useNativeDriver: true }).start();
    } else {
      Animated.timing(progress, { toValue: 0, duration: motion.base, useNativeDriver: true }).start(({ finished }) => {
        if (finished) setMounted(false);
      });
    }
  }, [visible, progress]);

  if (!mounted) return null;
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color.scrim, opacity: progress }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" />
        </Animated.View>
        <Animated.View
          style={[
            styles.sheet,
            {
              maxHeight: Math.min(height * maxHeightRatio, height - keyboard - insets.top - space.xl),
              marginBottom: keyboard,
              paddingBottom: keyboard ? space.md : insets.bottom + space.xl,
            },
            { transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }] },
          ]}
        >
          <View style={styles.handle} />
          {title ? (
            <Text variant="heading" style={styles.title}>
              {title}
            </Text>
          ) : null}
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: color.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: space.lg + 2,
    paddingTop: space.sm + 2,
  },
  handle: { alignSelf: 'center', width: 40, height: size.progress, borderRadius: 2, backgroundColor: palette.handle, marginBottom: space.md },
  title: { paddingBottom: space.sm },
  footer: { paddingTop: space.md },
});
