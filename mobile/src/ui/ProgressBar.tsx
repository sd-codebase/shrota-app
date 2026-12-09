import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { color, radius, size } from '../theme';

export interface ProgressBarProps {
  /** 0 to 1. */
  value: number;
  /** Fill colour; defaults to the accent. Use on top of orange (mini player) with the ink colour. */
  fill?: string;
  track?: string;
  style?: StyleProp<ViewStyle>;
}

export function ProgressBar({ value, fill = color.accent, track = color.track, style }: ProgressBarProps) {
  const pct = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0)) * 100;
  return (
    <View
      style={[styles.track, { backgroundColor: track }, style]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
    >
      <View style={[styles.fill, { width: `${pct}%`, backgroundColor: fill }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: size.progress, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
});
