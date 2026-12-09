import React from 'react';
import { ActivityIndicator, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { color, radius, size, space } from '../theme';
import { Icon, IconName } from './Icon';
import { Text } from './Text';
import { Touchable } from './Touchable';
import { ColorKey, resolveColor } from './colorKeys';

export type ButtonVariant = 'primary' | 'outline' | 'secondary' | 'danger' | 'ghost';
export type ButtonSize = 'md' | 'sm';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  /** Stretch to the width of the parent (default). Inside a row use ButtonRow. */
  fullWidth?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const look: Record<ButtonVariant, { bg: string; border: string; ink: ColorKey }> = {
  primary: { bg: color.accent, border: color.accent, ink: 'onAccent' },
  outline: { bg: 'transparent', border: color.outline, ink: 'text' },
  secondary: { bg: color.surfaceRaised, border: color.surfaceRaised, ink: 'text' },
  danger: { bg: color.danger, border: color.danger, ink: 'text' },
  ghost: { bg: 'transparent', border: 'transparent', ink: 'accent' },
};

/** The one button. Primary = the main action on a screen; at most one per view. */
export function Button({
  label,
  onPress,
  variant = 'primary',
  size: buttonSize = 'md',
  icon,
  loading = false,
  disabled = false,
  fullWidth = true,
  accessibilityLabel,
  style,
}: ButtonProps) {
  const v = look[variant];
  const height = buttonSize === 'md' ? size.button : size.buttonSmall;
  return (
    <Touchable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ busy: loading }}
      style={[
        styles.base,
        { height, backgroundColor: v.bg, borderColor: v.border, borderRadius: radius.pill },
        fullWidth ? styles.full : styles.auto,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={resolveColor(v.ink)} />
      ) : (
        <View style={styles.content}>
          {icon ? <Icon name={icon} size="sm" color={v.ink} /> : null}
          <Text variant={buttonSize === 'md' ? 'button' : 'buttonSmall'} color={v.ink} numberOfLines={1}>
            {label}
          </Text>
        </View>
      )}
    </Touchable>
  );
}

/** Two or three buttons side by side, sharing the width equally. */
export function ButtonRow({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.row}>
      {React.Children.map(children, (child) => (child ? <View style={styles.rowItem}>{child}</View> : null))}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, paddingHorizontal: space.xxl },
  full: { alignSelf: 'stretch' },
  auto: { alignSelf: 'flex-start' },
  content: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  row: { flexDirection: 'row', gap: space.md },
  rowItem: { flex: 1 },
});
