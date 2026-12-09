import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { color, radius, space } from '../theme';
import { Touchable } from './Touchable';

export interface CardProps {
  children: React.ReactNode;
  variant?: 'surface' | 'raised';
  /** Inner padding (default). Turn off for full-bleed content such as list rows. */
  padded?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** The standard container for grouped content. Tappable when `onPress` is given. */
export function Card({ children, variant = 'surface', padded = true, onPress, accessibilityLabel, style }: CardProps) {
  const base = [styles.card, variant === 'raised' ? styles.raised : styles.surface, padded ? styles.padded : null, style];
  if (onPress) {
    return (
      <Touchable onPress={onPress} accessibilityLabel={accessibilityLabel} style={base}>
        {children}
      </Touchable>
    );
  }
  return <View style={base}>{children}</View>;
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.md },
  surface: { backgroundColor: color.surface },
  raised: { backgroundColor: color.surfaceRaised },
  padded: { padding: space.md },
});
