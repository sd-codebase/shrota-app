import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { color, radius, size } from '../theme';
import { Icon, IconName, IconSize } from './Icon';
import { Text } from './Text';
import { Touchable } from './Touchable';
import { ColorKey } from './colorKeys';

export type IconButtonVariant = 'plain' | 'surface' | 'accent';

export interface IconButtonProps {
  icon: IconName;
  onPress: () => void;
  /** Required: icon-only controls need a spoken name. */
  label: string;
  variant?: IconButtonVariant;
  iconSize?: IconSize;
  iconColor?: ColorKey;
  disabled?: boolean;
  /** A number shows a count (99+ capped); true shows a dot. */
  badge?: number | boolean;
  style?: StyleProp<ViewStyle>;
}

const bg: Record<IconButtonVariant, string> = {
  plain: 'transparent',
  surface: color.surfaceRaised,
  accent: color.accent,
};

/** Round icon-only button. Always at least 44x44 so it is easy to hit. */
export function IconButton({ icon, onPress, label, variant = 'plain', iconSize = 'md', iconColor, disabled, badge, style }: IconButtonProps) {
  const ink: ColorKey = iconColor ?? (variant === 'accent' ? 'onAccent' : 'text');
  const showBadge = badge === true || (typeof badge === 'number' && badge > 0);
  return (
    <Touchable
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={typeof badge === 'number' && badge > 0 ? `${label}, ${badge} new` : label}
      style={[styles.base, { backgroundColor: bg[variant] }, style]}
    >
      <Icon name={icon} size={iconSize} color={ink} />
      {showBadge ? (
        <View style={typeof badge === 'number' ? styles.count : styles.dot}>
          {typeof badge === 'number' ? (
            <Text variant="tag" color="onAccent">
              {badge > 99 ? '99+' : badge}
            </Text>
          ) : null}
        </View>
      ) : null}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  base: { width: size.touch, height: size.touch, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 10, right: 10, width: 10, height: 10, borderRadius: 5, backgroundColor: color.accent, borderWidth: 1.5, borderColor: color.background },
  count: {
    position: 'absolute',
    top: 4,
    right: 2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
