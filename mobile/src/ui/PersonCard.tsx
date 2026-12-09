import React from 'react';
import { StyleSheet } from 'react-native';
import { size, space } from '../theme';
import { Avatar } from './Avatar';
import { Text } from './Text';
import { Touchable } from './Touchable';

export interface PersonCardProps {
  name: string;
  imageUrl?: string | null;
  /** e.g. "12 books". */
  subtitle?: string;
  onPress: () => void;
  diameter?: number;
}

/** Round photo with a name: authors, narrators and publishers in rails and grids. */
export function PersonCard({ name, imageUrl, subtitle, onPress, diameter = size.avatarLarge }: PersonCardProps) {
  return (
    <Touchable onPress={onPress} accessibilityLabel={subtitle ? `${name}, ${subtitle}` : name} style={[styles.card, { width: diameter + space.lg }]}>
      <Avatar name={name} imageUrl={imageUrl} diameter={diameter} />
      <Text variant="bodyStrong" align="center" numberOfLines={2} style={styles.name}>
        {name}
      </Text>
      {subtitle ? (
        <Text variant="caption" color="muted" align="center" numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center' },
  name: { marginTop: space.sm },
});
