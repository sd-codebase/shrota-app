import React from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from '../theme';
import { BookCardData } from './bookCardData';
import { BookTags } from './BookTags';
import { Cover } from './Cover';
import { ProgressBar } from './ProgressBar';
import { Text } from './Text';
import { Touchable } from './Touchable';

export interface BookCardProps {
  book: BookCardData;
  onPress: (book: BookCardData) => void;
  /** The `payments` feature flag: with it off no Free / Prime / Subscriber badge is drawn. */
  paymentsEnabled: boolean;
  /** Card width in px. Defaults to the standard rail width. Use '100%' inside a grid cell. */
  width?: number | '100%';
}

const RAIL_WIDTH = 128;

/**
 * THE book card: cover, two-line title, author, access badge and (if listening) progress.
 * Used in every rail and grid. Do not create another book card: add a prop here instead.
 */
export function BookCard({ book, onPress, paymentsEnabled, width = RAIL_WIDTH }: BookCardProps) {
  const locked = paymentsEnabled && !book.owned && book.accessType !== undefined && book.accessType !== 'free';
  return (
    <Touchable
      onPress={() => onPress(book)}
      accessibilityLabel={book.subtitle ? `${book.title}, ${book.subtitle}` : book.title}
      style={{ width }}
    >
      <Cover uri={book.coverUrl} title={book.title} locked={locked} />
      <View style={styles.info}>
        <Text variant="cardTitle" numberOfLines={2}>
          {book.title}
        </Text>
        {book.subtitle ? (
          <Text variant="caption" color="muted" numberOfLines={1}>
            {book.subtitle}
          </Text>
        ) : null}
        <BookTags accessType={book.accessType} owned={book.owned} paymentsEnabled={paymentsEnabled} />
        {book.progress && book.progress > 0 ? <ProgressBar value={book.progress} style={styles.progress} /> : null}
      </View>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  info: { paddingTop: space.sm },
  progress: { marginTop: space.sm - 1 },
});
