import React from 'react';
import { DimensionValue, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { color, palette, radius } from '../theme';
import { Icon } from './Icon';
import { Text } from './Text';

export interface CoverProps {
  uri?: string | null;
  /** Used for the placeholder and the spoken label. */
  title: string;
  /** Width in px, or '100%' to fill the parent (height follows: covers are square). */
  width?: DimensionValue;
  radiusSize?: number;
  /** Small lock badge in the corner: content the listener cannot play yet. */
  locked?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Square book cover with a branded placeholder when there is no image, and an optional lock badge. */
export function Cover({ uri, title, width = '100%', radiusSize = radius.sm, locked = false, style }: CoverProps) {
  return (
    <View style={[{ width, aspectRatio: 1, borderRadius: radiusSize }, styles.frame, style]}>
      {uri ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" transition={150} accessibilityLabel={title} />
      ) : (
        <View style={styles.placeholder}>
          <Text variant="bodyStrong" numberOfLines={3}>
            {title}
          </Text>
          <Text variant="tag" color="accent" align="center">
            shrota.in
          </Text>
        </View>
      )}
      {locked ? (
        <View style={styles.lock} accessibilityLabel="Locked">
          <Icon name="lock-closed" size={14} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: color.surfaceRaised },
  placeholder: { flex: 1, justifyContent: 'space-between', padding: 10, backgroundColor: color.surface },
  lock: { position: 'absolute', top: 6, right: 6, width: 26, height: 26, borderRadius: 13, backgroundColor: palette.scrimSoft, alignItems: 'center', justifyContent: 'center' },
});
