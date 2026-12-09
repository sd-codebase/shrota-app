import React, { useEffect, useRef } from 'react';
import { Animated, DimensionValue, StyleProp, ViewStyle } from 'react-native';
import { color, motion, radius } from '../theme';

export interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  radiusSize?: number;
  style?: StyleProp<ViewStyle>;
}

/** Pulsing placeholder block shown while content loads. Compose several to mimic a layout. */
export function Skeleton({ width = '100%', height = 16, radiusSize = radius.sm, style }: SkeletonProps) {
  const opacity = useRef(new Animated.Value(0.45)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: motion.sheet * 3, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: motion.sheet * 3, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width, height, borderRadius: radiusSize, backgroundColor: color.surfaceRaised, opacity }, style]}
    />
  );
}
