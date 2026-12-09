import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { size as sizes } from '../theme';
import { ColorKey, resolveColor } from './colorKeys';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];
export type IconSize = 'sm' | 'md' | 'lg' | number;

const sizeMap = { sm: sizes.iconSmall, md: sizes.icon, lg: sizes.iconLarge } as const;

export interface IconProps {
  name: IconName;
  size?: IconSize;
  color?: ColorKey;
}

/** One icon set (Ionicons) with named sizes and colours, so icons look the same everywhere. */
export function Icon({ name, size = 'md', color = 'text' }: IconProps) {
  const px = typeof size === 'number' ? size : sizeMap[size];
  return <Ionicons name={name} size={px} color={resolveColor(color)} />;
}
