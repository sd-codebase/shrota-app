import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { color, palette, radius, shadow, size, space } from '../theme';
import { Cover } from './Cover';
import { IconButton } from './IconButton';
import { ProgressBar } from './ProgressBar';
import { Text } from './Text';
import { Touchable } from './Touchable';

export interface MiniPlayerBarProps {
  title: string;
  subtitle?: string;
  coverUrl?: string | null;
  playing: boolean;
  /** 0 to 1 within the current chapter. */
  progress?: number;
  onOpen: () => void;
  onTogglePlay: () => void;
  /** Position it (absolute, above the tab bar). */
  style?: StyleProp<ViewStyle>;
}

/** The orange "now playing" bar. Presentational: the app's player state is wired in by the caller. */
export function MiniPlayerBar({ title, subtitle, coverUrl, playing, progress = 0, onOpen, onTogglePlay, style }: MiniPlayerBarProps) {
  return (
    <View style={[styles.bar, shadow.raised, style]}>
      <Touchable onPress={onOpen} accessibilityLabel={`Now playing: ${title}. Open player`} style={styles.main}>
        <Cover uri={coverUrl} title={title} width={40} radiusSize={8} />
        <View style={styles.text}>
          <Text variant="bodyStrong" color="onAccent" numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="caption" color="onAccent" numberOfLines={1} style={styles.sub}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </Touchable>
      <IconButton
        icon={playing ? 'pause' : 'play'}
        onPress={onTogglePlay}
        label={playing ? 'Pause' : 'Play'}
        iconSize="sm"
        iconColor="accent"
        style={styles.play}
      />
      {progress > 0 ? <ProgressBar value={progress} fill={color.textOnAccent} track={palette.inkTrack} style={styles.progress} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: size.miniPlayer, borderRadius: radius.lg, backgroundColor: color.accent, flexDirection: 'row', alignItems: 'center', paddingRight: space.sm - 2, overflow: 'hidden' },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md - 2, paddingLeft: space.sm + 2, height: '100%' },
  text: { flex: 1 },
  sub: { opacity: 0.8 },
  play: { backgroundColor: color.textOnAccent },
  progress: { position: 'absolute', left: 0, right: 0, bottom: 0, borderRadius: 0, height: 3 },
});
