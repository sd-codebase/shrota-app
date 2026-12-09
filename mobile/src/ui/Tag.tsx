import React from 'react';
import { StyleSheet, View } from 'react-native';
import { color, radius, space } from '../theme';
import { Icon } from './Icon';
import { Text } from './Text';
import { ColorKey } from './colorKeys';

export type TagKind = 'free' | 'prime' | 'subscriber' | 'owned' | 'neutral';

const look: Record<TagKind, { bg: string; ink: ColorKey; label: string }> = {
  free: { bg: color.free, ink: 'text', label: 'Free' },
  prime: { bg: color.accent, ink: 'onAccent', label: 'Prime' },
  subscriber: { bg: color.border, ink: 'text', label: 'Subscriber' },
  owned: { bg: color.surfaceRaised, ink: 'accent', label: 'Owned' },
  neutral: { bg: color.border, ink: 'text', label: '' },
};

export interface TagProps {
  kind: TagKind;
  /** Override the default English label (for translated text, or kind="neutral"). */
  label?: string;
}

/** Small status label on covers and rows: Free, Prime, Subscriber, Owned. */
export function Tag({ kind, label }: TagProps) {
  const v = look[kind];
  const text = label ?? v.label;
  return (
    <View style={[styles.tag, { backgroundColor: v.bg }]}>
      {kind === 'owned' ? <Icon name="checkmark" size={12} color={v.ink} /> : null}
      <Text variant="tag" color={v.ink} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: { flexDirection: 'row', alignItems: 'center', gap: space.xxs, alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 2, borderRadius: radius.xs },
});
