import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Dimensions, Linking, Animated } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { motion, palette, space } from '../theme';
import { Button } from '../ui';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// The bottom button(s) only appear after this long, so the image gets
// guaranteed visibility before the user can act on it.
const BUTTONS_DELAY_MS = 2000;

// Bottom scrim so the buttons stay legible over bright or busy images.
// Built from stacked bands rather than expo-linear-gradient, which is a
// native module and would force a dev-client rebuild for one gradient.
const SCRIM_HEIGHT = 300;
const SCRIM_BANDS = 24;
const SCRIM_MAX_ALPHA = 0.72;

interface AppOpenAdOverlayProps {
  imageUrl: string;
  link?: string;
  onClose: () => void;
}

/**
 * Full-screen "welcome image" overlay shown once per app launch, after the
 * splash screen has handed off to Login/MainTabs. Rendered as a sibling
 * overlay at the navigator root — it does not touch or depend on
 * SplashScreen's own logic at all.
 */
export function AppOpenAdOverlay({ imageUrl, link, onClose }: AppOpenAdOverlayProps) {
  const insets = useSafeAreaInsets();
  const [showButtons, setShowButtons] = useState(false);
  const slideAnim = useRef(new Animated.Value(60)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timer = setTimeout(() => setShowButtons(true), BUTTONS_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (showButtons) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: motion.sheet,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: motion.sheet,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [showButtons, slideAnim, fadeAnim]);

  const handleKnowMore = () => {
    if (link) {
      Linking.openURL(link).catch(() => {
        // Ignore — if the link can't be opened there's nothing else to do here
      });
    }
  };

  return (
    <View style={styles.overlay}>
      <StatusBar style="light" />
      <Image
        source={{ uri: imageUrl }}
        style={styles.image}
        contentFit="cover"
        // If the image can't be loaded there is nothing to advertise, so skip
        // the overlay entirely rather than stranding the user on a black screen.
        onError={onClose}
      />

      {showButtons && (
        <Animated.View pointerEvents="none" style={[styles.scrim, { opacity: fadeAnim }]}>
          {Array.from({ length: SCRIM_BANDS }, (_, i) => {
            const t = (i + 1) / SCRIM_BANDS;
            return (
              <View
                key={i}
                style={{ flex: 1, backgroundColor: palette.black, opacity: t * t * SCRIM_MAX_ALPHA }}
              />
            );
          })}
        </Animated.View>
      )}

      {showButtons && (
        <Animated.View
          style={[
            styles.buttonContainer,
            {
              paddingBottom: insets.bottom + space.xl,
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {link ? <Button label="Know More" onPress={handleKnowMore} style={styles.button} /> : null}
          <Button label="Continue to Shrota" variant="ghost" fullWidth={false} onPress={onClose} style={styles.continue} />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    backgroundColor: palette.black,
    zIndex: 1000,
    elevation: 1000,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  scrim: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: SCRIM_HEIGHT,
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: space.xl,
    gap: space.md,
  },
  button: { width: '100%', maxWidth: 360 },
  // fullWidth={false} pins a button to the left; this one belongs in the middle.
  continue: { alignSelf: 'center' },
});
