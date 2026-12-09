import React from 'react';
import { StyleSheet, View } from 'react-native';
import { pagePadding, space } from '../theme';
import { Text } from './Text';
import { Touchable } from './Touchable';

export interface SectionHeaderProps {
  title: string;
  /** Shows the link on the right when given (usually "See all"). */
  actionLabel?: string;
  onAction?: () => void;
}

/** Heading above a rail or list, with an optional "See all" link. */
export function SectionHeader({ title, actionLabel, onAction }: SectionHeaderProps) {
  return (
    <View style={styles.row}>
      <Text variant="heading" style={styles.title} numberOfLines={2} accessibilityRole="header">
        {title}
      </Text>
      {actionLabel && onAction ? (
        <Touchable onPress={onAction} accessibilityLabel={`${actionLabel}: ${title}`} hitSlop={8}>
          <Text variant="bodyStrong" color="accent">
            {actionLabel}
          </Text>
        </Touchable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: pagePadding, paddingTop: space.lg, paddingBottom: space.sm },
  title: { flex: 1, marginRight: space.md },
});
