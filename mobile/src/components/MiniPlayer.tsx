import React from 'react';
import { StyleSheet } from 'react-native';
import { usePlayer } from '../context/PlayerContext';
import { usePlayerStore } from '../stores/playerStore';
import { navigate } from '../navigation';
import { pagePadding } from '../theme';
import { MiniPlayerBar, useMiniPlayerBottom } from '../ui';
import { DEFAULT_AUDIOBOOK_ARTWORK } from '../constants/placeholders';

/**
 * The global "now playing" bar. Rendered ONCE by the tab navigator, above the floating tab bar,
 * so screens do not draw their own. Wires the player state into the presentational MiniPlayerBar.
 */
export function MiniPlayer() {
  const { togglePlayPause } = usePlayer();
  const { currentBook, currentChapterIndex, isPlaying, progress } = usePlayerStore();
  const bottom = useMiniPlayerBottom();

  if (!currentBook) return null;
  const chapter = currentBook.chapters[currentChapterIndex];

  return (
    <MiniPlayerBar
      title={currentBook.title}
      subtitle={`Ch. ${currentChapterIndex + 1}: ${chapter?.title ?? 'Loading...'}`}
      coverUrl={chapter?.thumbnail || currentBook.thumbnail || DEFAULT_AUDIOBOOK_ARTWORK}
      playing={isPlaying}
      progress={progress}
      onOpen={() => navigate('Player', { book: currentBook })}
      onTogglePlay={togglePlayPause}
      style={[styles.pos, { bottom }]}
    />
  );
}

const styles = StyleSheet.create({
  pos: { position: 'absolute', left: pagePadding, right: pagePadding },
});
