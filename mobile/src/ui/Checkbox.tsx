import React from 'react';
import { StyleSheet, View } from 'react-native';
import { color, radius, space } from '../theme';
import { Icon } from './Icon';
import { Text } from './Text';
import { Touchable } from './Touchable';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Text next to the box. A string, or Text nodes when it contains links. */
  children: React.ReactNode;
  /** Spoken label when `children` is not a plain string. */
  accessibilityLabel?: string;
}

/** Tick box with its label (terms and conditions, preferences). The whole row is tappable. */
export function Checkbox({ checked, onChange, children, accessibilityLabel }: CheckboxProps) {
  return (
    <Touchable
      onPress={() => onChange(!checked)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel ?? (typeof children === 'string' ? children : undefined)}
      style={styles.row}
    >
      <View style={[styles.box, checked ? styles.on : styles.off]}>{checked ? <Icon name="checkmark" size={14} color="onAccent" /> : null}</View>
      <Text variant="caption" color="muted" style={styles.label}>
        {children}
      </Text>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md - 2, minHeight: 44 },
  box: { width: 22, height: 22, borderRadius: radius.xs, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: color.accent, borderColor: color.accent },
  off: { backgroundColor: color.surface, borderColor: color.outline },
  label: { flex: 1 },
});
