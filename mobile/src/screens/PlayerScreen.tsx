import React, { useState, useEffect, useCallback, useRef } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Slider from '@react-native-community/slider';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ChapterRow } from '../components/ChapterRow';
import { usePlayer, PLAYBACK_SPEEDS, SKIP_SECONDS } from '../context/PlayerContext';
import { useDownload } from '../context/DownloadContext';
import { useAuth } from '../context/AuthContext';
import { RootStackParamList } from '../types';
import { formatPlaybackTime } from '../utils/formatters';
import { getLikeStatus, likeBook, unlikeBook } from '../services/userActivityApi';
import { shareBook } from '../utils/share';
import { DOWNLOAD_FEATURE_ENABLED } from '../config';
import { Feather } from '@expo/vector-icons';
import { resolveColor } from '../ui/colorKeys';
import { color, pagePadding, radius, size, space } from '../theme';
import { BottomSheet, Chip, Cover, Dialog, Icon, IconButton, Screen, Text, Touchable } from '../ui';

type PlayerScreenProps = NativeStackScreenProps<RootStackParamList, 'Player'>;

export function PlayerScreen({ navigation, route }: PlayerScreenProps) {
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { book } = route.params;
  const { isAuthenticated } = useAuth();
  const {
    currentBook,
    currentChapterIndex,
    isPlaying,
    position,
    duration,
    playbackSpeed,
    togglePlayPause,
    seekTo,
    skipForward,
    skipBackward,
    nextChapter,
    previousChapter,
    playChapter,
    setPlaybackSpeed,
  } = usePlayer();

  const [showChapterList, setShowChapterList] = useState(false);
  const [showSpeedPicker, setShowSpeedPicker] = useState(false);
  const [showSleepTimer, setShowSleepTimer] = useState(false);
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState<number | null>(null);
  const [sleepTimerRemaining, setSleepTimerRemaining] = useState<number>(0);
  const sleepTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [isLiked, setIsLiked] = useState(false);
  const [isLikeLoading, setIsLikeLoading] = useState(false);
  const [notice, setNotice] = useState<{ title: string; message: string } | null>(null);
  const [confirmDeleteDownload, setConfirmDeleteDownload] = useState(false);

  const SLEEP_TIMER_OPTIONS = [5, 10, 15, 30, 45, 60];

  const {
    isDownloaded,
    isDownloading,
    getDownloadProgress,
    downloadBook,
    deleteDownload,
  } = useDownload();

  const bookIsDownloaded = isDownloaded(book.id);
  const bookIsDownloading = isDownloading(book.id);
  const downloadProgress = getDownloadProgress(book.id);

  // Fetch like status on mount
  useEffect(() => {
    if (isAuthenticated) {
      getLikeStatus(book.id)
        .then((status) => setIsLiked(status.is_liked))
        .catch((err) => console.log('Failed to fetch like status:', err));
    }
  }, [book.id, isAuthenticated]);

  // Sleep timer countdown
  useEffect(() => {
    if (!sleepTimerMinutes || !isPlaying) return;

    sleepTimerRef.current = setInterval(() => {
      setSleepTimerRemaining((prev) => {
        if (prev <= 1) {
          // Timer finished - pause playback
          togglePlayPause();
          setSleepTimerMinutes(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (sleepTimerRef.current) {
        clearInterval(sleepTimerRef.current);
      }
    };
  }, [sleepTimerMinutes, isPlaying]);

  const handleSetSleepTimer = (minutes: number) => {
    setSleepTimerMinutes(minutes);
    setSleepTimerRemaining(minutes * 60);
    setShowSleepTimer(false);
  };

  const handleCancelSleepTimer = () => {
    setSleepTimerMinutes(null);
    setSleepTimerRemaining(0);
    setShowSleepTimer(false);
  };

  const formatSleepTimerRemaining = () => {
    const mins = Math.floor(sleepTimerRemaining / 60);
    const secs = sleepTimerRemaining % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleLikeToggle = useCallback(async () => {
    if (!isAuthenticated) {
      setNotice({ title: 'Login required', message: 'Please log in to like books.' });
      return;
    }

    setIsLikeLoading(true);
    try {
      if (isLiked) {
        await unlikeBook(book.id);
        setIsLiked(false);
      } else {
        await likeBook(book.id);
        setIsLiked(true);
      }
    } catch (error) {
      console.error('Like toggle failed:', error);
    } finally {
      setIsLikeLoading(false);
    }
  }, [book.id, isLiked, isAuthenticated]);

  const handleDownload = async () => {
    if (bookIsDownloaded) {
      setConfirmDeleteDownload(true);
    } else if (!bookIsDownloading) {
      try {
        await downloadBook(book);
        setNotice({ title: 'Downloaded', message: 'This book is now available for offline listening.' });
      } catch (error) {
        setNotice({ title: 'Download failed', message: error instanceof Error ? error.message : 'Download failed' });
      }
    }
  };

  const currentChapter = currentBook?.chapters[currentChapterIndex];
  // Shorter phones: shrink the cover so the speed and sleep buttons never end up under the system bar.
  const artSize = Math.max(150, Math.min(340, windowHeight - insets.bottom - 560));
  const playableChaptersCount = currentBook?.chapters.length ?? 0;
  const hasNextChapter = currentBook && currentChapterIndex < playableChaptersCount - 1;
  const hasPrevChapter = currentBook && currentChapterIndex > 0;

  const downloadIcon = bookIsDownloaded ? 'checkmark-circle' : 'download-outline';

  return (
    <Screen
      scroll={false}
      header={{
        title: 'Now Playing',
        onBack: () => navigation.goBack(),
        backLabel: 'Minimise player',
        right: (
          <View style={styles.headerActions}>
            <IconButton icon="share-outline" label="Share this audiobook" onPress={() => shareBook({ book })} />
            <IconButton
              icon={isLiked ? 'heart' : 'heart-outline'}
              iconColor={isLiked ? 'danger' : 'text'}
              label={isLiked ? 'Remove from favourites' : 'Add to favourites'}
              disabled={isLikeLoading}
              onPress={handleLikeToggle}
            />
            {DOWNLOAD_FEATURE_ENABLED ? (
              bookIsDownloading ? (
                <View style={styles.downloadBadge} accessibilityLabel="Downloading">
                  <Text variant="caption" color="onAccent">
                    {Math.round(downloadProgress?.progress || 0)}%
                  </Text>
                </View>
              ) : (
                <IconButton icon={downloadIcon} iconColor={bookIsDownloaded ? 'success' : 'text'} label={bookIsDownloaded ? 'Delete download' : 'Download for offline'} onPress={handleDownload} />
              )
            ) : null}
            <IconButton icon="list" label="Chapters" onPress={() => setShowChapterList(true)} />
          </View>
        ),
      }}
    >
      <View style={[styles.content, { paddingBottom: insets.bottom + space.lg }]}>
        <Cover uri={currentChapter?.thumbnail || book.thumbnail} title={book.title} width="100%" radiusSize={radius.md} style={[styles.artwork, { maxWidth: artSize, maxHeight: artSize }]} />

        <View style={styles.info}>
          <Text variant="title" numberOfLines={2} align="center">
            {book.title}
          </Text>
          <Text variant="body" color="muted" align="center">
            {book.author}
          </Text>
          {currentChapter ? (
            <Text variant="bodyStrong" color="accent" align="center" numberOfLines={2}>
              Chapter {currentChapterIndex + 1}: {currentChapter.title}
            </Text>
          ) : null}
        </View>

        <View>
          <Slider
            style={styles.slider}
            value={position}
            minimumValue={0}
            maximumValue={duration || 1}
            minimumTrackTintColor={color.accent}
            maximumTrackTintColor={color.track}
            thumbTintColor={color.accent}
            onSlidingComplete={seekTo}
            accessibilityLabel="Seek"
          />
          <View style={styles.times}>
            <Text variant="caption" color="muted">
              {formatPlaybackTime(position)}
            </Text>
            <Text variant="caption" color="muted">
              {formatPlaybackTime(duration)}
            </Text>
          </View>
        </View>

        <View style={styles.controls}>
          <IconButton icon="play-skip-back" label="Previous chapter" disabled={!hasPrevChapter} onPress={previousChapter} />
          <SkipButton label={`Back ${SKIP_SECONDS} seconds`} onPress={skipBackward} back />
          <Touchable onPress={togglePlayPause} accessibilityLabel={isPlaying ? 'Pause' : 'Play'} style={styles.play}>
            <Icon name={isPlaying ? 'pause' : 'play'} size={36} color="onAccent" />
          </Touchable>
          <SkipButton label={`Forward ${SKIP_SECONDS} seconds`} onPress={skipForward} />
          <IconButton icon="play-skip-forward" label="Next chapter" disabled={!hasNextChapter} onPress={nextChapter} />
        </View>

        {playableChaptersCount > 1 ? (
          <Text variant="caption" color="muted" align="center">
            Chapter {currentChapterIndex + 1} of {playableChaptersCount}
          </Text>
        ) : null}

        <View style={styles.bottom}>
          <Chip size="lg" icon="speedometer-outline" label={`${playbackSpeed}x`} selected={false} onPress={() => setShowSpeedPicker(true)} />
          <Chip
            size="lg"
            icon="moon-outline"
            label={sleepTimerMinutes ? formatSleepTimerRemaining() : 'Sleep'}
            selected={!!sleepTimerMinutes}
            onPress={() => setShowSleepTimer(true)}
          />
        </View>
      </View>

      <BottomSheet visible={showSpeedPicker} onClose={() => setShowSpeedPicker(false)} title="Playback speed">
        <View style={styles.options}>
          {PLAYBACK_SPEEDS.map((speed) => (
            <Chip
              key={speed}
              size="lg"
              label={`${speed}x`}
              selected={playbackSpeed === speed}
              onPress={() => {
                setPlaybackSpeed(speed);
                setShowSpeedPicker(false);
              }}
            />
          ))}
        </View>
      </BottomSheet>

      <BottomSheet visible={showSleepTimer} onClose={() => setShowSleepTimer(false)} title="Sleep timer">
        {sleepTimerMinutes ? (
          <Text variant="body" color="accent" style={styles.timerNote}>
            Timer active: {formatSleepTimerRemaining()} remaining
          </Text>
        ) : null}
        <View style={styles.options}>
          {SLEEP_TIMER_OPTIONS.map((mins) => (
            <Chip key={mins} size="lg" label={`${mins} min`} selected={sleepTimerMinutes === mins} onPress={() => handleSetSleepTimer(mins)} />
          ))}
        </View>
        {sleepTimerMinutes ? (
          <Touchable onPress={handleCancelSleepTimer} accessibilityLabel="Cancel timer" style={styles.cancelTimer}>
            <Text variant="bodyStrong" color="accent">
              Cancel timer
            </Text>
          </Touchable>
        ) : null}
      </BottomSheet>

      <BottomSheet visible={showChapterList} onClose={() => setShowChapterList(false)} title="Chapters">
        <View style={styles.chapterList}>
          {book.chapters.map((chapter, index) => {
            const isPlayable = !!(chapter.isPublished && chapter.audioUrl);
            const active = currentBook?.chapters[currentChapterIndex]?.id === chapter.id;
            return (
              <ChapterRow
                key={chapter.id}
                title={`${index + 1}. ${chapter.title}`}
                coverUrl={chapter.thumbnail || book.thumbnail}
                duration={chapter.duration}
                active={active}
                playing={active && isPlaying}
                comingSoon={!chapter.isPublished}
                onPress={() => {
                  if (!isPlayable) return;
                  const playableIndex = currentBook?.chapters.findIndex((ch) => ch.id === chapter.id) ?? -1;
                  if (playableIndex >= 0) {
                    playChapter(playableIndex);
                    setShowChapterList(false);
                  }
                }}
              />
            );
          })}
        </View>
      </BottomSheet>

      <Dialog
        visible={confirmDeleteDownload}
        title="Delete download"
        message={`Remove "${book.title}" from downloads?`}
        cancel={{ label: 'Cancel', onPress: () => setConfirmDeleteDownload(false) }}
        confirm={{
          label: 'Delete',
          destructive: true,
          onPress: async () => {
            setConfirmDeleteDownload(false);
            await deleteDownload(book.id);
          },
        }}
      />
      <Dialog
        visible={notice !== null}
        title={notice?.title ?? ''}
        message={notice?.message}
        confirm={{ label: 'OK', onPress: () => setNotice(null) }}
      />
    </Screen>
  );
}

/** Skip button: an open circular arrow (counter-clockwise for back) with the number of seconds inside. */
function SkipButton({ label, onPress, back }: { label: string; onPress: () => void; back?: boolean }) {
  return (
    <Touchable onPress={onPress} accessibilityLabel={label} style={styles.skip}>
      {/* Tilted so the arrowhead sits at the top of the ring; the number stays upright. */}
      <Feather
        name={back ? 'rotate-ccw' : 'rotate-cw'}
        size={34}
        color={resolveColor('text')}
        style={{ transform: [{ rotate: back ? '45deg' : '-45deg' }] }}
      />
      <Text variant="bodyStrong" style={styles.skipNumber}>
        {SKIP_SECONDS}
      </Text>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  downloadBadge: { minWidth: size.touch, height: size.touch, alignItems: 'center', justifyContent: 'center' },
  content: { flex: 1, paddingHorizontal: pagePadding, paddingTop: space.lg, paddingBottom: space.xl, justifyContent: 'space-between' },
  artwork: { alignSelf: 'center', maxWidth: 340, maxHeight: 340 },
  info: { gap: space.xs },
  slider: { width: '100%', height: 40 },
  times: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.sm },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  play: { width: 72, height: 72, borderRadius: radius.pill, backgroundColor: color.accent, alignItems: 'center', justifyContent: 'center' },
  skip: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  skipNumber: { position: 'absolute', top: 16, fontSize: 10, lineHeight: 13, textAlign: 'center', includeFontPadding: false },
  bottom: { flexDirection: 'row', justifyContent: 'center', gap: space.md },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingVertical: space.md },
  timerNote: { paddingBottom: space.xs },
  cancelTimer: { alignSelf: 'center', paddingVertical: space.md },
  chapterList: { gap: space.sm, paddingVertical: space.sm },
});
