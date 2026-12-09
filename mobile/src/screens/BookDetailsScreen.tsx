import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ChapterRow } from '../components/ChapterRow';
import { usePlayer } from '../context/PlayerContext';
import { AudioBook, AudioChapter, RootStackParamList, HomeStackParamList, BookProgress, Genre, Language, Publication } from '../types';
import { formatDuration } from '../utils/formatters';
import { getBookProgress } from '../services/userActivityApi';
import { getBookChapterProgress, ChapterProgress } from '../services/chapterProgressService';
import { fetchGenres, fetchLanguages, fetchPublications, fetchBookById } from '../services/api';
import { useIsBookPlaying, useCurrentBook, useCurrentChapterIndex, useIsPlaying, usePlaybackProgress } from '../stores/playerStore';
import { shareBook } from '../utils/share';
import { Analytics } from '../services/analytics';
import { BookAccess, getBookAccess } from '../services/paymentsApi';
import { useBilling } from '../context/BillingContext';
import { useFeatureFlags } from '../context/FeatureFlagsContext';
import { color, pagePadding, radius, size, space } from '../theme';
import { RatingsCard } from '../components/RatingsCard';
import { Button, ChipSummary, Cover, Icon, IconButton, IconName, Dialog, Screen, SectionHeader, Skeleton, Tag, Text } from '../ui';

type NavigationProp = NativeStackNavigationProp<RootStackParamList & HomeStackParamList>;
type BookDetailsRouteProp = RouteProp<HomeStackParamList, 'BookDetails'>;

/** A labelled row: icon plus the first writer / narrator / genre, with "+N" for the rest. */
function MetaRow({ icon, label, items }: { icon: IconName; label: string; items: { name: string; onPress?: () => void }[] }) {
  if (items.length === 0) return null;
  return (
    <View style={styles.metaRow}>
      <Icon name={icon} size="md" color="accent" />
      <ChipSummary title={label} items={items.map((i) => ({ label: i.name, onPress: i.onPress }))} />
    </View>
  );
}

export function BookDetailsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<BookDetailsRouteProp>();
  const { book: initialBook } = route.params;

  const { playBook, togglePlayPause } = usePlayer();
  const [savedProgress, setSavedProgress] = useState<BookProgress | null>(null);
  const [chapterProgressMap, setChapterProgressMap] = useState<Map<number, ChapterProgress>>(new Map());

  // Full book data (fetched if initial book has no chapters)
  const [fullBook, setFullBook] = useState<AudioBook | null>(null);
  const [loadingBook, setLoadingBook] = useState(false);
  // Paywall: null until the server has answered "can this user listen?"
  const [access, setAccess] = useState<BookAccess | null>(null);
  // Localised Google Play price for a Prime book, e.g. "₹49.00".
  const [playPrice, setPlayPrice] = useState<string | null>(null);
  const [purchasing, setPurchasing] = useState(false);
  const [notice, setNotice] = useState<{ title: string; message: string } | null>(null);
  const billing = useBilling();
  // Off: the server opens every book and the app shows no purchase UI.
  const paymentsEnabled = useFeatureFlags().isEnabled('payments');

  // Use fullBook if available, otherwise use initialBook
  const book = fullBook || initialBook;

  // Lookup tables for metadata enrichment
  const [genres, setGenres] = useState<Genre[]>([]);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [publications, setPublications] = useState<Publication[]>([]);

  // Use Zustand store for current playing state
  const currentBook = useCurrentBook();
  const isThisBookPlaying = useIsBookPlaying(book.id);
  const currentChapterIndex = useCurrentChapterIndex();
  const isPlaying = useIsPlaying();
  const { position: currentPosition, duration: currentDuration } = usePlaybackProgress();

  const sortedChapters = [...book.chapters].sort((a, b) => a.order - b.order);
  const publishedChapters = sortedChapters.filter((c) => c.isPublished);
  const totalChapters = sortedChapters.length;

  // Fetch full book data if initial book has no chapters
  useEffect(() => {
    const fetchFullBook = async () => {
      if (initialBook.chapters.length === 0) {
        setLoadingBook(true);
        try {
          const bookData = await fetchBookById(initialBook.id);
          setFullBook(bookData);
        } catch (error) {
          console.error('Failed to fetch full book data:', error);
        } finally {
          setLoadingBook(false);
        }
      }
    };
    fetchFullBook();
  }, [initialBook.id, initialBook.chapters.length]);

  // Re-check on focus so a purchase finished elsewhere (restore, a pending
  // UPI payment completing, a subscription bought on the plans screen)
  // unlocks the book when the user comes back to it.
  useFocusEffect(
    useCallback(() => {
      getBookAccess(initialBook.id)
        .then(setAccess)
        .catch((error) => console.log('Could not fetch book access:', error));
    }, [initialBook.id, paymentsEnabled])
  );

  const isLocked = access !== null && !access.can_listen;

  // Show Play's real price on the buy button once we know it's for sale.
  useEffect(() => {
    if (!isLocked || !access?.play_product_id) return;
    billing
      .getBookPrice(access.play_product_id)
      .then(setPlayPrice)
      .catch((error) => console.log('Could not load Play price:', error));
  }, [isLocked, access?.play_product_id]);

  const handleBuy = async (current: BookAccess): Promise<boolean> => {
    if (!current.play_product_id) {
      setNotice({ title: 'Not available yet', message: "This audiobook can't be bought right now. Please try again later." });
      return false;
    }
    setPurchasing(true);
    try {
      const outcome = await billing.buyBook(current.play_product_id);
      if (outcome.status === 'granted') {
        setAccess(await getBookAccess(book.id));
        return true;
      }
      if (outcome.status === 'pending') {
        setNotice({
          title: 'Payment pending',
          message: "We'll unlock this audiobook as soon as Google Play confirms your payment.",
        });
      } else if (outcome.status === 'failed') {
        setNotice({ title: 'Purchase failed', message: outcome.message });
      }
      return false;
    } finally {
      setPurchasing(false);
    }
  };

  /**
   * Gate every playback start. Resolves true when playback may go ahead;
   * otherwise explains the book is locked.
   */
  const ensureCanListen = async (): Promise<boolean> => {
    let current = access;
    if (current === null) {
      try {
        current = await getBookAccess(book.id);
        setAccess(current);
      } catch {
        setNotice({ title: 'Connection problem', message: 'Could not check access to this book. Please try again.' });
        return false;
      }
    }
    if (current.can_listen) return true;

    // Locked: buy it (Prime) or see plans (Subscriber) — both through
    // Google Play Billing, the only payment method allowed in the app.
    if (current.access_type === 'prime_only') {
      return handleBuy(current);
    }
    navigation.navigate('Subscription');
    return false;
  };

  // Track book viewed event
  useEffect(() => {
    Analytics.trackBookViewed(initialBook.id, 'browse');
  }, [initialBook.id]);

  // Check if book has progress for "Resume" button
  const hasProgress = savedProgress !== null && !savedProgress.is_completed && savedProgress.progress_percentage > 0;

  // Enrich book with resolved names from lookup tables
  const enrichedBook = useMemo(() => {
    const result = { ...book };

    // Resolve genre names if not already present
    if (!result.genreNames?.length && result.genre_ids?.length && genres.length > 0) {
      result.genreNames = result.genre_ids
        .map(id => genres.find(g => g.id === id)?.name)
        .filter(Boolean) as string[];
    }

    // Resolve language name if not already present
    if (!result.languageName && result.language_id && languages.length > 0) {
      result.languageName = languages.find(l => l.id === result.language_id)?.name;
    }

    // Resolve publisher name if not already present
    if (!result.publisher_name && result.publisher_id && publications.length > 0) {
      result.publisher_name = publications.find(p => p.id === result.publisher_id)?.name;
    }

    return result;
  }, [book, genres, languages, publications]);

  // Fetch lookup tables for metadata enrichment
  useEffect(() => {
    const loadLookupTables = async () => {
      try {
        const [genresData, languagesData, publicationsData] = await Promise.all([
          fetchGenres().catch(() => []),
          fetchLanguages().catch(() => []),
          fetchPublications().catch(() => []),
        ]);
        setGenres(genresData);
        setLanguages(languagesData);
        setPublications(publicationsData);
      } catch (error) {
        console.log('Could not fetch lookup tables:', error);
      }
    };
    loadLookupTables();
  }, []);

  useEffect(() => {
    const fetchProgress = async () => {
      // Fetch server progress for "Resume" button
      try {
        const progress = await getBookProgress(book.id);
        setSavedProgress(progress);
      } catch (error) {
        // User might not be authenticated
        setSavedProgress(null);
      }

      // Fetch local chapter progress for all chapters
      try {
        const chapterProgress = await getBookChapterProgress(book.id);
        const progressMap = new Map<number, ChapterProgress>();
        chapterProgress.forEach(cp => {
          progressMap.set(cp.chapterIndex, cp);
        });
        setChapterProgressMap(progressMap);
      } catch (error) {
        console.log('Could not fetch chapter progress:', error);
      }
    };
    fetchProgress();
  }, [book.id]);

  const handlePlayPauseBook = async () => {
    if (isThisBookPlaying) {
      await togglePlayPause();
    } else {
      if (!(await ensureCanListen())) return;
      const sortedBook = { ...book, chapters: sortedChapters };
      await playBook(sortedBook);
      navigation.navigate('Player', { book: sortedBook });
    }
  };

  const handlePlayChapter = async (chapter: AudioChapter, index: number) => {
    if (!chapter.isPublished || !chapter.audioUrl) return;

    const sortedBook = { ...book, chapters: sortedChapters };
    const publishedSortedChapters = sortedChapters.filter((c) => c.isPublished && c.audioUrl);
    const publishedIndex = publishedSortedChapters.findIndex((c) => c.id === chapter.id);

    // Check if this chapter is currently playing
    const isThisChapterPlaying = currentBook?.id === book.id && currentChapterIndex === publishedIndex && isPlaying;

    if (isThisChapterPlaying) {
      await togglePlayPause();
    } else if (publishedIndex !== -1) {
      if (!(await ensureCanListen())) return;
      await playBook(sortedBook, publishedIndex);
      navigation.navigate('Player', { book: sortedBook, chapterIndex: publishedIndex });
    }
  };


  const chapterRow = (chapter: AudioChapter, index: number) => {
    const isPlayable = !!(chapter.isPublished && chapter.audioUrl);
    const publishedIndex = sortedChapters.filter((c) => c.isPublished && c.audioUrl).findIndex((c) => c.id === chapter.id);
    const active = currentBook?.id === book.id && currentChapterIndex === publishedIndex;

    // Live position while this chapter is loaded, otherwise what was saved on the device.
    const saved = chapterProgressMap.get(publishedIndex);
    let percent = 0;
    if (active && currentDuration > 0) percent = Math.min((currentPosition / currentDuration) * 100, 100);
    else if (saved && saved.duration > 0) percent = Math.min((saved.position / saved.duration) * 100, 100);
    else if (saved && chapter.duration > 0) percent = Math.min((saved.position / chapter.duration) * 100, 100);

    return (
      <ChapterRow
        key={chapter.id}
        title={`${chapter.order}. ${chapter.title}`}
        coverUrl={chapter.thumbnail || book.thumbnail}
        duration={chapter.duration}
        progress={percent / 100}
        active={active}
        playing={active && isPlaying}
        comingSoon={!chapter.isPublished}
        locked={isLocked && chapter.isPublished}
        onPress={() => (isPlayable ? handlePlayChapter(chapter, index) : undefined)}
      />
    );
  };

  const header = {
    onBack: () => navigation.goBack(),
    right: <IconButton icon="share-outline" label="Share this audiobook" onPress={() => shareBook({ book })} />,
  };

  if (loadingBook) {
    return (
      <Screen header={header}>
        <View style={styles.loading}>
          <Skeleton width={size.coverHero} height={size.coverHero} radiusSize={radius.md} />
          <Skeleton width="70%" height={26} />
          <Skeleton width="45%" height={16} />
        </View>
      </Screen>
    );
  }

  const authors = enrichedBook.author.split(', ').map((name, i) => ({
    name: name.trim(),
    onPress: () => {
      const id = enrichedBook.author_ids?.[i];
      if (id) navigation.navigate('AuthorDetails', { authorId: id, authorName: name.trim() });
    },
  }));
  const narrators = (enrichedBook.narrator ? enrichedBook.narrator.split(', ') : []).map((name, i) => ({
    name: name.trim(),
    onPress: () => {
      const id = enrichedBook.artist_ids?.[i];
      if (id) navigation.navigate('ArtistDetails', { artistId: id, artistName: name.trim() });
    },
  }));
  const publisher = enrichedBook.publisher_name
    ? [
        {
          name: enrichedBook.publisher_name,
          onPress: () => {
            if (enrichedBook.publisher_id) {
              navigation.navigate('PublicationDetails', { publicationId: enrichedBook.publisher_id, publicationName: enrichedBook.publisher_name! });
            }
          },
        },
      ]
    : [];
  const genreChips = (enrichedBook.genreNames ?? []).map((name, i) => ({
    name,
    onPress: () => {
      const id = enrichedBook.genre_ids?.[i];
      if (id) navigation.navigate('GenreDetails', { genreId: id, genreName: name });
    },
  }));

  const playLabel = isLocked
    ? access?.access_type === 'prime_only'
      ? `Buy for ${playPrice || `₹${access.prime_price}`}`
      : 'Subscribe to Listen'
    : isThisBookPlaying
      ? 'Pause Audiobook'
      : hasProgress
        ? 'Resume Audiobook'
        : 'Play Audiobook';
  const playIcon: IconName = isLocked ? (access?.access_type === 'prime_only' ? 'cart' : 'star') : isThisBookPlaying ? 'pause' : 'play';

  return (
    <Screen header={header}>
      <View style={styles.hero}>
        <Cover uri={book.thumbnail} title={book.title} width={size.coverHero} radiusSize={radius.md} />
      </View>

      <View style={styles.body}>
        <Text variant="title" align="center">{book.title}</Text>

        {paymentsEnabled && access && access.access_type !== 'free' ? (
          <View style={styles.accessRow}>
            <Tag kind={access.access_type === 'prime_only' ? 'prime' : 'subscriber'} />
            {access.can_listen ? (
              <Text variant="caption" color="success">
                {access.access_type === 'prime_only' ? 'Purchased' : 'Included in your subscription'}
              </Text>
            ) : null}
          </View>
        ) : null}

        <MetaRow icon="create-outline" label="Writers" items={authors} />
        <MetaRow icon="mic-outline" label="Narrators" items={narrators} />
        <MetaRow icon="business-outline" label="Publication" items={publisher} />
        <MetaRow icon="library-outline" label="Genres" items={genreChips} />

        <View style={styles.stats}>
          {enrichedBook.languageName ? (
            <View style={styles.stat}>
              <Icon name="language-outline" size="sm" color="accent" />
              <Text variant="body" color="muted">
                {enrichedBook.languageName}
              </Text>
            </View>
          ) : null}
          <View style={styles.stat}>
            <Icon name="time-outline" size="sm" color="accent" />
            <Text variant="body" color="muted">
              {formatDuration(book.duration)}
            </Text>
          </View>
          <View style={styles.stat}>
            <Icon name="list-outline" size="sm" color="accent" />
            <Text variant="body" color="muted">
              {publishedChapters.length} / {totalChapters} chapters
            </Text>
          </View>
        </View>

        <Button label={playLabel} icon={playIcon} onPress={handlePlayPauseBook} loading={purchasing} style={styles.play} />

        <RatingsCard bookId={book.id} onPress={() => (navigation as any).navigate('Reviews', { bookId: book.id, bookTitle: book.title })} />

        {book.description ? (
          <View style={styles.about}>
            <Text variant="heading">About this book</Text>
            <Text variant="body" color="soft" style={styles.description}>
              {book.description}
            </Text>
          </View>
        ) : null}
      </View>

      <SectionHeader title="Chapters" />
      <View style={styles.chapters}>{sortedChapters.map(chapterRow)}</View>
      <Dialog visible={notice !== null} title={notice?.title ?? ''} message={notice?.message} confirm={{ label: 'OK', onPress: () => setNotice(null) }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { alignItems: 'center', gap: space.md, paddingTop: space.xl },
  hero: { alignItems: 'center', paddingVertical: space.xl },
  body: { paddingHorizontal: pagePadding, gap: space.md },
  accessRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  stats: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: space.xs },
  stat: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  play: { marginTop: space.sm },
  about: { gap: space.sm, paddingTop: space.md },
  description: { lineHeight: 22 },
  chapters: { paddingHorizontal: pagePadding, gap: space.sm },
});
