import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FilterSectionDef, FilterSelection, FilterSheet } from '../components/FilterSheet';
import { useFeatureFlags } from '../context/FeatureFlagsContext';
import {
  fetchExploreBooks,
  fetchGenres,
  fetchLanguages,
  fetchAuthors,
  fetchArtists,
  fetchPublications,
} from '../services/api';
import { Analytics } from '../services/analytics';
import { AudioBook, ExploreFilters, HomeStackParamList } from '../types';
import { color, pagePadding, space } from '../theme';
import { BookCard, BookRow, EmptyState, IconButton, Screen, SearchField, Skeleton, fromAudioBook } from '../ui';
import { filterSingleLine, LIMITS } from '../utils/inputRules';

type NavigationProp = NativeStackNavigationProp<HomeStackParamList>;
type ExploreRouteProp = RouteProp<HomeStackParamList, 'Explore'>;

const DEBOUNCE_DELAY = 500;
const PAGE_SIZE = 20;

// Section keys of the filter sheet, mapped to the API's filter fields.
const FILTER_KEYS: Record<string, keyof ExploreFilters> = {
  genre: 'genreIds',
  language: 'languageIds',
  writer: 'authorIds',
  artist: 'artistIds',
  publication: 'publisherIds',
};

const toSelection = (f: ExploreFilters): FilterSelection => {
  const out: FilterSelection = {};
  for (const [key, field] of Object.entries(FILTER_KEYS)) out[key] = (f[field] as string[] | undefined) ?? [];
  return out;
};

const fromSelection = (s: FilterSelection): ExploreFilters => {
  const out: ExploreFilters = {};
  for (const [key, field] of Object.entries(FILTER_KEYS)) {
    const ids = s[key] ?? [];
    if (ids.length > 0) (out as Record<string, unknown>)[field] = ids;
  }
  return out;
};

export function ExploreScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<ExploreRouteProp>();
  const { isEnabled } = useFeatureFlags();
  const paymentsEnabled = isEnabled('payments');

  // The Search tab's own root has nowhere to go back to; opened from elsewhere (Home, an author page) it does.
  const canGoBack = (route.name as string) !== 'ExploreMain' && navigation.canGoBack();
  const params = route.params;
  const screenTitle = params?.title || 'Explore';

  const initialFilters = (): ExploreFilters => ({
    ...(params?.authorId ? { authorIds: [params.authorId] } : {}),
    ...(params?.artistId ? { artistIds: [params.artistId] } : {}),
    ...(params?.publisherId ? { publisherIds: [params.publisherId] } : {}),
    ...(params?.genreId ? { genreIds: [params.genreId] } : {}),
  });

  const [books, setBooks] = useState<AudioBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const [failed, setFailed] = useState(false);
  const [isGridView, setIsGridView] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [filters, setFilters] = useState<ExploreFilters>(initialFilters);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sections, setSections] = useState<FilterSectionDef[]>([
    { key: 'genre', title: 'Genre', options: [], searchable: true },
    { key: 'language', title: 'Language', options: [] },
    { key: 'writer', title: 'Writer', options: [], searchable: true },
    { key: 'artist', title: 'Artist', options: [], searchable: true },
    { key: 'publication', title: 'Publication', options: [], searchable: true },
  ]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstRun = useRef(true);

  useEffect(() => {
    (async () => {
      const [genres, languages, authors, artists, publications] = await Promise.all([
        fetchGenres().catch(() => []),
        fetchLanguages().catch(() => []),
        fetchAuthors().catch(() => []),
        fetchArtists().catch(() => []),
        fetchPublications().catch(() => []),
      ]);
      const options = { genre: genres, language: languages, writer: authors, artist: artists, publication: publications };
      setSections((prev) => prev.map((s) => ({ ...s, options: options[s.key as keyof typeof options] ?? [] })));
    })();
  }, []);

  const fetchBooks = useCallback(async (current: ExploreFilters, currentOffset: number, append = false) => {
    try {
      setFailed(false);
      if (!append) setLoading(true);
      const data = await fetchExploreBooks(current, PAGE_SIZE, currentOffset);
      setBooks((prev) => (append ? [...prev, ...data] : data));
      setHasMore(data.length === PAGE_SIZE);
      if (!append && current.search) Analytics.trackSearch(current.search, data.length);
    } catch (error) {
      console.error('Failed to fetch books:', error);
      if (!append) setFailed(true);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  // The first run loads straight away; later changes to the search text wait for a pause in typing.
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(
      () => {
        const next = { ...filters, search: searchText || undefined };
        setFilters(next);
        setOffset(0);
        fetchBooks(next, 0);
      },
      firstRun.current ? 0 : DEBOUNCE_DELAY
    );
    firstRun.current = false;
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  const applyFilters = (selection: FilterSelection) => {
    const next = { ...fromSelection(selection), search: searchText || undefined };
    setFilters(next);
    setOffset(0);
    fetchBooks(next, 0);
    setSheetOpen(false);
    for (const [key, field] of Object.entries(FILTER_KEYS)) {
      const ids = next[field] as string[] | undefined;
      if (ids?.length) Analytics.trackFilterApplied(key === 'writer' ? 'author' : key === 'publication' ? 'publisher' : key, ids.join(','));
    }
  };

  const loadMore = () => {
    if (loadingMore || !hasMore || loading) return;
    setLoadingMore(true);
    const next = offset + PAGE_SIZE;
    setOffset(next);
    fetchBooks(filters, next, true);
  };

  const selection = useMemo(() => toSelection(filters), [filters]);
  const activeFilterCount = Object.values(selection).reduce((n, ids) => n + ids.length, 0);
  const openBook = (id: string) => {
    const book = books.find((b) => b.id === id);
    if (book) navigation.navigate('BookDetails', { book });
  };

  let results: React.ReactNode;
  if (loading) {
    results = (
      <View style={styles.grid}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={styles.cell}>
            <Skeleton height={150} />
            <Skeleton width="80%" height={14} style={styles.skeletonLine} />
          </View>
        ))}
      </View>
    );
  } else if (failed) {
    results = (
      <EmptyState icon="cloud-offline-outline" title="Could not load books" message="Check your connection and try again." actionLabel="Try again" onAction={() => fetchBooks(filters, 0)} />
    );
  } else {
    results = (
      <FlatList
        data={books}
        keyExtractor={(b) => b.id}
        key={isGridView ? 'grid' : 'list'}
        numColumns={isGridView ? 2 : 1}
        columnWrapperStyle={isGridView ? styles.columns : undefined}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) =>
          isGridView ? (
            <View style={styles.cell}>
              <BookCard book={fromAudioBook(item)} width="100%" paymentsEnabled={paymentsEnabled} onPress={(c) => openBook(c.id)} />
            </View>
          ) : (
            <BookRow book={fromAudioBook(item)} paymentsEnabled={paymentsEnabled} onPress={(c) => openBook(c.id)} />
          )
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={loadingMore ? <ActivityIndicator style={styles.footer} color={color.accent} /> : null}
        ListEmptyComponent={<EmptyState icon="search-outline" title="No books found" message="Try a different search or fewer filters." />}
        showsVerticalScrollIndicator={false}
      />
    );
  }

  return (
    <Screen header={{ title: screenTitle, onBack: canGoBack ? () => navigation.goBack() : undefined }} scroll={false}>
      <View style={styles.toolbar}>
        <View style={styles.search}>
          <SearchField value={searchText} onChangeText={(t) => setSearchText(filterSingleLine(t, LIMITS.search))} placeholder="Search books by title" maxLength={LIMITS.search} />
        </View>
        <IconButton icon="options-outline" label="Filters" variant="surface" badge={activeFilterCount || undefined} onPress={() => setSheetOpen(true)} />
        <IconButton icon={isGridView ? 'list' : 'grid'} label={isGridView ? 'Show as list' : 'Show as grid'} variant="surface" onPress={() => setIsGridView(!isGridView)} />
      </View>
      {results}
      <FilterSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} sections={sections} value={selection} onApply={applyFilters} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: pagePadding, paddingVertical: space.md },
  search: { flex: 1 },
  listContent: { paddingHorizontal: pagePadding, paddingBottom: space.xxl * 3, gap: space.md },
  columns: { gap: space.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, paddingHorizontal: pagePadding },
  cell: { flex: 1 },
  skeletonLine: { marginTop: space.sm },
  footer: { paddingVertical: space.lg },
});
