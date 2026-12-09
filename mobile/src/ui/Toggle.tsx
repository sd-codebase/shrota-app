import React from 'react';
import { Switch } from 'react-native';
import { color, palette } from '../theme';

export interface ToggleProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}

/** On/off switch. Uses the native switch (best accessibility) in the app colours. */
export function Toggle({ value, onValueChange, label, disabled }: ToggleProps) {
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      accessibilityLabel={label}
      trackColor={{ false: color.toggleOff, true: color.accent }}
      thumbColor={palette.white}
    />
  );
}
