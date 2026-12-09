import React from 'react';
import { Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import { disabledOpacity, pressedOpacity } from '../theme';

export interface TouchableProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  /** Fade on press. Turn off when the control changes colour on press itself. */
  fade?: boolean;
}

/**
 * Base of every tappable thing: consistent press feedback and disabled look.
 * Prefer Button, IconButton, Chip or ListRow; use this only for custom tappable layouts.
 */
export function Touchable({ style, fade = true, disabled, accessibilityRole = 'button', children, ...rest }: TouchableProps) {
  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityState={{ disabled: Boolean(disabled), ...rest.accessibilityState }}
      disabled={disabled}
      {...rest}
      style={({ pressed }) => [style, fade && pressed ? { opacity: pressedOpacity } : null, disabled ? { opacity: disabledOpacity } : null]}
    >
      {children}
    </Pressable>
  );
}
