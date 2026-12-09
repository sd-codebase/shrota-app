import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { color, radius, size } from '../theme';
import { Text } from './Text';

export interface AvatarProps {
  name?: string;
  imageUrl?: string | null;
  /** Diameter in px. */
  diameter?: number;
}

/** First letter of the name (works for Marathi: counts whole characters, not code units). */
export function initialOf(name?: string): string {
  const first = Array.from((name ?? '').trim())[0];
  return first ? first.toUpperCase() : '?';
}

/** Round photo, or the person's initial on orange when there is no photo. */
export function Avatar({ name, imageUrl, diameter = size.avatar }: AvatarProps) {
  const box = { width: diameter, height: diameter, borderRadius: radius.pill };
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [imageUrl]);
  if (imageUrl && !failed) {
    return <Image source={{ uri: imageUrl }} style={[box, styles.photo]} contentFit="cover" accessibilityLabel={name} onError={() => setFailed(true)} />;
  }
  return (
    <View style={[box, styles.initial]} accessibilityLabel={name}>
      <Text variant={diameter >= 64 ? 'title' : 'subtitle'} color="onAccent">
        {initialOf(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { backgroundColor: color.surfaceRaised },
  initial: { backgroundColor: color.accent, alignItems: 'center', justifyContent: 'center' },
});
