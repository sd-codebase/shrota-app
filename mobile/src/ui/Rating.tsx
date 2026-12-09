import React from 'react';
import { StyleSheet, View } from 'react-native';
import { color, space } from '../theme';
import { Icon } from './Icon';
import { Touchable } from './Touchable';

export interface RatingProps {
  /** 0 to 5 (can be fractional when only displaying). */
  value: number;
  /** Provide to let the listener choose a rating. Omit to just display it. */
  onChange?: (value: number) => void;
  starSize?: number;
}

/** Five stars. Display-only, or tappable when `onChange` is given. */
export function Rating({ value, onChange, starSize = 18 }: RatingProps) {
  const stars = [1, 2, 3, 4, 5].map((n) => {
    const name = value >= n - 0.25 ? 'star' : value >= n - 0.75 ? 'star-half' : 'star-outline';
    const icon = <Icon name={name} size={starSize} color="accent" />;
    if (!onChange) return <View key={n}>{icon}</View>;
    return (
      <Touchable key={n} onPress={() => onChange(n)} accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`} style={styles.target} hitSlop={4}>
        {icon}
      </Touchable>
    );
  });
  return (
    <View
      style={styles.row}
      accessible={!onChange}
      accessibilityLabel={onChange ? undefined : `Rated ${value.toFixed(1)} out of 5`}
    >
      {stars}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xxs },
  target: { padding: space.xs },
});
