import React, { useEffect, useState, useCallback } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CompositeNavigationProp } from '@react-navigation/native';
import { useFeatureFlags } from '../context/FeatureFlagsContext';
import {
  fetchNewReleases,
  fetchFeaturedBooks,
  fetchBooksByGenre,
  fetchBecauseYouListenedTo,
} from '../services/api';
import { getContinueListening, getCompletedBooks } from '../services/userActivityApi';
import { AudioBook, BookProgress, RootStackParamList, HomeStackParamList, SectionType } from '../types';
import { getThumbnailUrl } from '../config';
import { Analytics, AnalyticsEvents } from '../services/analytics';
import { BookRow, EmptyState, Screen, Skeleton, fromAudioBook } from '../ui';
import { pagePadding, space } from '../theme';

type NavigationProp = CompositeNavigationProp<
  NativeStackNavigationProp<HomeStackParamList>,
  NativeStackNavigationProp<RootStackParamList>
>;

type SectionListRouteProp = RouteProp<HomeStackParamList, 'SectionList'>;

const PAGE_SIZE = 20;

export function SectionListScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<SectionListRouteProp>();
  const { sectionType, title, languageId, genreId, sourceBookId } = route.params;
  const paymentsEnabled = useFeatureFlags().isEnabled('payments');

  const [books, setBooks] = useState<AudioBook[]>([]);
  const [progressData, setProgressData] = useState<BookProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);

  // Track section viewed on mount
  useEffect(() => {
    Analytics.track(AnalyticsEvents.SECTION_VIEWED, {
      section_name: sectionType,
      section_title: title,
    });
  }, [sectionType, title]);

  const loadData = useCallback(async (isLoadMore = false) => {
    try {
      if (isLoadMore) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      let newBooks: AudioBook[] = [];
      const currentOffset = isLoadMore ? offset : 0;

      switch (sectionType) {
        case 'new-releases':
          // Backend uses user preferences for language filtering
          newBooks = await fetchNewReleases();
          setHasMore(false); // API returns all at once
          break;
        case 'featured':
          // Backend uses user preferences for language filtering
          newBooks = await fetchFeaturedBooks();
          setHasMore(false); // API returns all at once
          break;
        case 'continue-listening':
          const progress = await getContinueListening();
          setProgressData(progress);
          // Transform progress data to AudioBook format
          newBooks = progress
            .filter((p) => !p.is_completed)
            .map((p) => ({
              id: p.book_id,
              title: p.book_title || 'Unknown Book',
              author: p.book_author_names?.join(', ') || 'Unknown Author',
              thumbnail: p.book_thumbnail ? getThumbnailUrl(p.book_thumbnail) : '',
              chapters: [],
              duration: p.book_duration || 0,
              description: '',
            }));
          setHasMore(false);
          break;
        case 'genre':
          if (genreId) {
            // Backend uses user preferences for language filtering
            newBooks = await fetchBooksByGenre(genreId, PAGE_SIZE, currentOffset);
            setHasMore(newBooks.length === PAGE_SIZE);
          }
          break;
        case 'because-you-listened':
          if (sourceBookId) {
            // Get completed and in-progress books to build exclusion list
            const completed = await getCompletedBooks();
            const inProgress = await getContinueListening();
            const excludeIds = [
              ...completed.map((b) => b.book_id),
              ...inProgress.filter((p) => !p.is_completed).map((p) => p.book_id),
            ];

            // Backend uses user preferences for language filtering
            newBooks = await fetchBecauseYouListenedTo(
              sourceBookId,
              excludeIds,
              PAGE_SIZE,
              currentOffset
            );
            setHasMore(newBooks.length === PAGE_SIZE);
          }
          break;
      }

      if (isLoadMore) {
        setBooks((prev) => [...prev, ...newBooks]);
        setOffset(currentOffset + newBooks.length);
      } else {
        setBooks(newBooks);
        setOffset(newBooks.length);
      }
    } catch (error) {
      console.error('Failed to load section data:', error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [sectionType, languageId, genreId, sourceBookId, offset]);

  useEffect(() => {
    loadData();
  }, [sectionType, languageId, genreId, sourceBookId]);

  const handleLoadMore = () => {
    if (!loadingMore && hasMore && (sectionType === 'genre' || sectionType === 'because-you-listened')) {
      loadData(true);
    }
  };


  const handleBookPress = (book: AudioBook) => {
    navigation.navigate('BookDetails', { book });
  };

  const renderItem = ({ item }: { item: AudioBook }) => {
    const progress =
      sectionType === 'continue-listening' ? progressData.find((p) => p.book_id === item.id) : undefined;
    const card = fromAudioBook(item);
    if (progress?.progress_percentage) card.progress = progress.progress_percentage / 100;
    return <BookRow book={card} paymentsEnabled={paymentsEnabled} onPress={() => handleBookPress(item)} />;
  };

  return (
    <Screen header={{ title, onBack: () => navigation.goBack() }} scroll={false}>
      {loading ? (
        <View style={styles.list}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} height={76} />
          ))}
        </View>
      ) : (
        <FlatList
          data={books}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[styles.list, books.length === 0 && styles.listEmpty]}
          ItemSeparatorComponent={Gap}
          ListEmptyComponent={<EmptyState icon="library-outline" title="No books found" message="There are no books in this section yet." />}
          ListFooterComponent={loadingMore ? <Skeleton height={76} /> : null}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          showsVerticalScrollIndicator={false}
        />
      )}
    </Screen>
  );
}

const Gap = () => <View style={{ height: space.sm }} />;

const styles = StyleSheet.create({
  list: { paddingHorizontal: pagePadding, paddingTop: space.sm, paddingBottom: space.xxl * 3, gap: space.sm },
  listEmpty: { flexGrow: 1, justifyContent: 'center' },
});
