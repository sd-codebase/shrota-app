import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation, CompositeNavigationProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { usePlayer } from '../context/PlayerContext';
import { useDownload } from '../context/DownloadContext';
import { useAuth } from '../context/AuthContext';
import { useFeatureFlags } from '../context/FeatureFlagsContext';
import { formatBytes } from '../services/downloadService';
import { getThumbnailUrl, DOWNLOAD_FEATURE_ENABLED } from '../config';
import { useCurrentBook, useIsPlaying } from '../stores/playerStore';
import { getContinueListening, getCompletedBooks, getLikedBooks } from '../services/userActivityApi';
import { DownloadedBook, RootStackParamList, BookshelfStackParamList, BookProgress, LikedBook, AudioBook } from '../types';
import { formatDuration } from '../utils/formatters';
import { pagePadding, space } from '../theme';
import { BookCardData, BookRow, ChipRow, Dialog, EmptyState, IconButton, Screen, Skeleton } from '../ui';

type NavigationProp = CompositeNavigationProp<
  NativeStackNavigationProp<BookshelfStackParamList>,
  NativeStackNavigationProp<RootStackParamList>
>;

type TabType = 'continue' | 'downloaded' | 'listened' | 'liked';

const ALL_TABS = [
  { key: 'continue' as const, label: 'Continue', icon: 'play-circle-outline' as const },
  { key: 'downloaded' as const, label: 'Downloaded', icon: 'download-outline' as const },
  { key: 'listened' as const, label: 'Listened', icon: 'checkmark-circle-outline' as const },
  { key: 'liked' as const, label: 'Favourites', icon: 'heart-outline' as const },
];

// The Downloaded tab disappears when the feature is switched off.
const TABS = DOWNLOAD_FEATURE_ENABLED ? ALL_TABS : ALL_TABS.filter((t) => t.key !== 'downloaded');

const EMPTY: Record<TabType, { icon: React.ComponentProps<typeof EmptyState>['icon']; title: string; message: string }> = {
  continue: { icon: 'play-circle-outline', title: 'Nothing in progress', message: 'Audiobooks you start listening to will appear here.' },
  downloaded: { icon: 'download-outline', title: 'No downloads', message: 'Download audiobooks to listen offline. Open a book and tap the download icon.' },
  listened: { icon: 'checkmark-circle-outline', title: 'Nothing finished yet', message: "Audiobooks you've finished listening to will appear here." },
  liked: { icon: 'heart-outline', title: 'No favourites', message: 'Tap the heart icon on any audiobook to add it to your favourites.' },
};

/** What the book page needs from a progress / favourite entry: it loads the chapters itself. */
function stubBook(id: string, title: string | undefined, authors: string[] | undefined, thumbnail: string | undefined, duration: number | undefined): AudioBook {
  return {
    id,
    title: title || 'Unknown',
    author: authors?.join(', ') || 'Unknown Author',
    thumbnail: thumbnail ? getThumbnailUrl(thumbnail) : '',
    chapters: [],
    duration: duration || 0,
    description: '',
  };
}

export function DownloadsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { playBook, togglePlayPause } = usePlayer();
  const { downloads, refreshDownloads, deleteDownload } = useDownload();
  const { isAuthenticated } = useAuth();
  const { isEnabled } = useFeatureFlags();
  const paymentsEnabled = isEnabled('payments');
  const [activeTab, setActiveTab] = useState<TabType>('continue');
  const [confirmDelete, setConfirmDelete] = useState<DownloadedBook | null>(null);

  const currentBook = useCurrentBook();
  const isPlaying = useIsPlaying();

  const [continueBooks, setContinueBooks] = useState<BookProgress[]>([]);
  const [listenedBooks, setListenedBooks] = useState<BookProgress[]>([]);
  const [likedBooks, setLikedBooks] = useState<LikedBook[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchTabData = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      if (activeTab === 'continue') setContinueBooks(await getContinueListening());
      else if (activeTab === 'listened') setListenedBooks(await getCompletedBooks());
      else if (activeTab === 'liked') setLikedBooks(await getLikedBooks());
    } catch (error) {
      console.log('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  }, [activeTab, isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      refreshDownloads();
      fetchTabData();
    }, [fetchTabData])
  );

  useEffect(() => {
    fetchTabData();
  }, [activeTab]);

  const sortedDownloads = useMemo(() => [...downloads].sort((a, b) => b.downloadedAt - a.downloadedAt), [downloads]);

  const progressRow = (p: BookProgress): { card: BookCardData; open: () => void } => ({
    card: {
      id: p.id,
      title: p.book_title || 'Unknown',
      subtitle: `${p.book_author_names?.join(', ') || 'Unknown Author'} · Ch. ${p.current_chapter_index + 1}`,
      coverUrl: p.book_thumbnail ? getThumbnailUrl(p.book_thumbnail) : null,
      progress: p.is_completed ? undefined : p.progress_percentage / 100,
    },
    open: () => navigation.navigate('BookDetails', { book: stubBook(p.book_id, p.book_title, p.book_author_names, p.book_thumbnail, p.book_duration) }),
  });

  const likedRow = (l: LikedBook): { card: BookCardData; open: () => void } => ({
    card: {
      id: l.id,
      title: l.book_title || 'Unknown',
      subtitle: l.book_author_names?.join(', ') || 'Unknown Author',
      coverUrl: l.book_thumbnail ? getThumbnailUrl(l.book_thumbnail) : null,
      durationSeconds: l.book_duration,
    },
    open: () => navigation.navigate('BookDetails', { book: stubBook(l.book_id, l.book_title, l.book_author_names, l.book_thumbnail, l.book_duration) }),
  });

  const downloadedRow = (d: DownloadedBook): { card: BookCardData; open: () => void } => ({
    card: {
      id: d.id,
      title: d.title,
      subtitle: `${d.author} · ${formatBytes(d.totalSize)}`,
      coverUrl: d.thumbnail || null,
      durationSeconds: d.duration,
    },
    open: async () => {
      if (currentBook?.id === d.id && isPlaying) await togglePlayPause();
      else await playBook(d);
    },
  });

  const list = <T,>(data: T[], build: (item: T) => { card: BookCardData; open: () => void }, key: (item: T) => string, trailing?: (item: T) => React.ReactNode) => (
    <FlatList
      data={data}
      keyExtractor={key}
      contentContainerStyle={[styles.list, data.length === 0 && styles.listEmpty]}
      ItemSeparatorComponent={Gap}
      renderItem={({ item }) => {
        const { card, open } = build(item);
        return <BookRow book={card} paymentsEnabled={paymentsEnabled} onPress={open} trailing={trailing?.(item)} />;
      }}
      ListEmptyComponent={<EmptyState {...EMPTY[activeTab]} />}
      showsVerticalScrollIndicator={false}
    />
  );

  let body: React.ReactNode;
  if (activeTab !== 'downloaded' && !isAuthenticated) {
    body = <EmptyState icon="person-outline" title="Login required" message="Please log in to keep track of your listening." />;
  } else if (loading && activeTab !== 'downloaded') {
    body = (
      <View style={styles.list}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height={76} />
        ))}
      </View>
    );
  } else if (activeTab === 'continue') {
    body = list(continueBooks, progressRow, (p) => p.id);
  } else if (activeTab === 'listened') {
    body = list(listenedBooks, progressRow, (p) => p.id);
  } else if (activeTab === 'liked') {
    body = list(likedBooks, likedRow, (l) => l.id);
  } else {
    body = list(sortedDownloads, downloadedRow, (d) => d.id, (d) => (
      <IconButton icon="trash-outline" iconColor="danger" label={`Delete download: ${d.title}`} onPress={() => setConfirmDelete(d)} />
    ));
  }

  return (
    <Screen header={{ title: 'Library' }} scroll={false}>
      <View style={styles.tabs}>
        <ChipRow options={TABS.map(({ key, label, icon }) => ({ key, label, icon }))} value={activeTab} onChange={setActiveTab} />
      </View>
      {body}
      <Dialog
        visible={confirmDelete !== null}
        title="Delete download"
        message={confirmDelete ? `Remove "${confirmDelete.title}" from your downloads?` : undefined}
        cancel={{ label: 'Cancel', onPress: () => setConfirmDelete(null) }}
        confirm={{
          label: 'Delete',
          destructive: true,
          onPress: async () => {
            const book = confirmDelete;
            setConfirmDelete(null);
            if (book) await deleteDownload(book.id);
          },
        }}
      />
    </Screen>
  );
}

function Gap() {
  return <View style={styles.gap} />;
}

const styles = StyleSheet.create({
  tabs: { paddingVertical: space.sm },
  list: { paddingHorizontal: pagePadding, paddingTop: space.sm, paddingBottom: space.xxl * 3, gap: space.sm },
  listEmpty: { flexGrow: 1, justifyContent: 'center' },
  gap: { height: space.sm },
});
