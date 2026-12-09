import React from 'react';
import { StyleSheet, View } from 'react-native';
import { color, radius, size, space } from '../theme';
import { formatDuration } from '../utils/formatters';
import { Cover, Icon, ProgressBar, Tag, Text, Touchable } from '../ui';

export interface ChapterRowProps {
  title: string;
  coverUrl?: string | null;
  /** Seconds. */
  duration?: number;
  /** 0 to 1; shows a percentage and bar when above 0. */
  progress?: number;
  /** This chapter is the one loaded in the player. */
  active?: boolean;
  playing?: boolean;
  /** Not published yet: shown locked with a "Coming soon" tag. */
  comingSoon?: boolean;
  /** The book needs buying or a subscription: still tappable (it starts the purchase), shown with a lock. */
  locked?: boolean;
  onPress: () => void;
}

/** One chapter in a book's list: cover, numbered title, length, progress, play/pause. */
export function ChapterRow({ title, coverUrl, duration, progress = 0, active, playing, comingSoon, locked, onPress }: ChapterRowProps) {
  return (
    <Touchable
      onPress={onPress}
      disabled={comingSoon}
      accessibilityLabel={comingSoon ? `${title}, coming soon` : locked ? `${title}, locked` : `${playing ? 'Pause' : 'Play'} ${title}`}
      style={[styles.row, active && styles.active, comingSoon && styles.dim]}
    >
      <Cover uri={coverUrl} title={title} width={size.rowCover} />
      <View style={styles.text}>
        <Text variant="cardTitle" numberOfLines={2} color={comingSoon ? 'muted' : 'text'}>
          {title}
        </Text>
        <View style={styles.meta}>
          {duration && duration > 0 ? (
            <Text variant="caption" color="muted">
              {formatDuration(duration)}
            </Text>
          ) : null}
          {progress > 0 ? (
            <Text variant="caption" color="accent">
              {Math.round(progress * 100)}%
            </Text>
          ) : null}
          {comingSoon ? <Tag kind="neutral" label="Coming soon" /> : null}
        </View>
        {progress > 0 ? <ProgressBar value={progress} style={styles.bar} /> : null}
      </View>
      <Icon
        name={comingSoon || locked ? 'lock-closed' : playing ? 'pause-circle' : 'play-circle'}
        size="lg"
        color={comingSoon || locked ? 'muted' : 'accent'}
      />
    </Touchable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: color.surface, borderRadius: radius.md, padding: space.sm + 2, borderWidth: 1, borderColor: 'transparent' },
  active: { borderColor: color.accent },
  dim: { opacity: 0.6 },
  text: { flex: 1 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: 2 },
  bar: { marginTop: space.sm - 1 },
});
