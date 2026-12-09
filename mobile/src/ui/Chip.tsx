import React from 'react';
import { ScrollView, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { color, pagePadding, radius, size, space } from '../theme';
import { Icon, IconName } from './Icon';
import { Text } from './Text';
import { Touchable } from './Touchable';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: IconName;
  size?: 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
}

/** Filter / category pill. Selected = orange fill. */
export function Chip({ label, selected = false, onPress, icon, size: chipSize = 'md', style }: ChipProps) {
  const height = chipSize === 'md' ? size.chip : size.chipLarge;
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={[
        styles.base,
        { height, borderRadius: radius.pill },
        selected ? styles.on : styles.off,
        style,
      ]}
    >
      {icon ? <Icon name={icon} size="sm" color={selected ? 'onAccent' : 'text'} /> : null}
      <Text variant="chip" color={selected ? 'onAccent' : 'text'} numberOfLines={1}>
        {label}
      </Text>
    </Touchable>
  );
}

export interface ChipOption<T extends string> {
  key: T;
  label: string;
  icon?: IconName;
}

export interface ChipRowProps<T extends string> {
  options: ChipOption<T>[];
  value: T | null;
  onChange: (key: T) => void;
  size?: 'md' | 'lg';
  /** Pad the first and last chip to the page edge (default). Turn off inside a padded container. */
  inset?: boolean;
}

/** A horizontally scrolling single-choice row of chips (genres, filters, sort). */
export function ChipRow<T extends string>({ options, value, onChange, size: chipSize, inset = true }: ChipRowProps<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.row, inset ? { paddingHorizontal: pagePadding } : null]}
    >
      {options.map((o) => (
        <Chip key={o.key} label={o.label} icon={o.icon} size={chipSize} selected={o.key === value} onPress={() => onChange(o.key)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs, paddingHorizontal: space.lg, borderWidth: 1.5 },
  on: { backgroundColor: color.accent, borderColor: color.accent },
  off: { backgroundColor: 'transparent', borderColor: color.outline },
  row: { gap: space.sm, paddingVertical: space.sm },
});
