import React from 'react';
import { StyleSheet, View } from 'react-native';
import { color, radius, size, space } from '../theme';
import { formatDuration } from '../utils/formatters';
import { BookCardData } from './bookCardData';
import { BookTags } from './BookTags';
import { Cover } from './Cover';
import { IconButton } from './IconButton';
import { ProgressBar } from './ProgressBar';
import { Text } from './Text';
import { Touchable } from './Touchable';

export interface BookRowProps {
  book: BookCardData;
  onPress: (book: BookCardData) => void;
  paymentsEnabled: boolean;
  /** Shows the round orange play button on the right (continue listening). */
  onPlay?: (book: BookCardData) => void;
  /** Anything else for the right edge instead of the play button (a menu, a remove button). */
  trailing?: React.ReactNode;
  playLabel?: string;
}

/** Horizontal book entry for lists: library, search results, continue listening. */
export function BookRow({ book, onPress, paymentsEnabled, onPlay, trailing, playLabel = 'Play' }: BookRowProps) {
  const locked = paymentsEnabled && !book.owned && book.accessType !== undefined && book.accessType !== 'free';
  const meta = [book.subtitle, book.durationSeconds ? formatDuration(book.durationSeconds) : null].filter(Boolean).join(' · ');
  return (
    <Touchable
      onPress={() => onPress(book)}
      accessibilityLabel={book.subtitle ? `${book.title}, ${book.subtitle}` : book.title}
      style={styles.row}
    >
      <Cover uri={book.coverUrl} title={book.title} width={size.rowCover} locked={locked} />
      <View style={styles.text}>
        <Text variant="cardTitle" numberOfLines={2}>
          {book.title}
        </Text>
        {meta ? (
          <Text variant="caption" color="muted" numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
        <BookTags accessType={book.accessType} owned={book.owned} paymentsEnabled={paymentsEnabled} />
        {book.progress && book.progress > 0 ? <ProgressBar value={book.progress} style={styles.progress} /> : null}
      </View>
      {trailing ??
        (onPlay ? <IconButton icon="play" variant="accent" iconSize="sm" label={`${playLabel}: ${book.title}`} onPress={() => onPlay(book)} /> : null)}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: color.surface, borderRadius: radius.md, padding: space.sm + 2 },
  text: { flex: 1 },
  progress: { marginTop: space.sm - 1 },
});
