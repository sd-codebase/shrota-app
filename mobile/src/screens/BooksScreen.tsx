import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { getUnreadCount } from '../services/inboxApi';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CompositeNavigationProp } from '@react-navigation/native';
import { PreferencesModal } from '../components/PreferencesModal';
import { useFeatureFlags } from '../context/FeatureFlagsContext';
import { fetchBecauseYouListenedTo } from '../services/api';
import { getCompletedBooks } from '../services/userActivityApi';
import { fetchHome, HomeBook, HomeData } from '../services/homeApi';
import { getUserPreferences, UserPreferences } from '../services/preferencesService';
import { AudioBook, RootStackParamList, HomeStackParamList, SectionType } from '../types';
import { color, pagePadding, space } from '../theme';
import { BookCard, BookCardData, Button, EmptyState, IconButton, RailSection, Screen, Skeleton, fromAudioBook } from '../ui';

type NavigationProp = CompositeNavigationProp<
  NativeStackNavigationProp<HomeStackParamList>,
  NativeStackNavigationProp<RootStackParamList>
>;

interface BecauseYouListenedSection {
  sourceId: string;
  sourceTitle: string;
  books: HomeBook[];
}

function toHomeBook(book: AudioBook): HomeBook {
  return { card: fromAudioBook(book), book };
}

export function BooksScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { isEnabled } = useFeatureFlags();
  const paymentsEnabled = isEnabled('payments');

  const [home, setHome] = useState<HomeData | null>(null);
  const [because, setBecause] = useState<BecauseYouListenedSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPreferences, setShowPreferences] = useState(false);
  const [editingPreferences, setEditingPreferences] = useState(false);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [unread, setUnread] = useState(0);

  // Bell badge: refresh whenever Home comes back into view (after reading the inbox, or a push arrives).
  useFocusEffect(
    useCallback(() => {
      getUnreadCount().then((r) => setUnread(r.unread_count)).catch(() => {});
    }, []),
  );

  // "Because you listened to ..." still comes from the per-book recommendations endpoint.
  const loadBecause = useCallback(async (data: HomeData) => {
    try {
      const completed = await getCompletedBooks();
      const sources = completed.length > 0 ? completed : [];
      if (sources.length === 0) return setBecause([]);
      const exclude = [
        ...new Set([...completed.map((b) => b.book_id), ...data.continueListening.map((c) => c.card.id)]),
      ];
      const sections: BecauseYouListenedSection[] = [];
      for (const source of sources.slice(0, 3)) {
        try {
          const recs = await fetchBecauseYouListenedTo(source.book_id, exclude, 10, 0);
          if (recs.length > 0) {
            sections.push({ sourceId: source.book_id, sourceTitle: source.book_title || 'Recommendations', books: recs.map(toHomeBook) });
          }
        } catch {
          // A failed recommendation row is skipped, not an error for the whole page.
        }
      }
      setBecause(sections);
    } catch {
      setBecause([]);
    }
  }, []);

  const load = useCallback(async () => {
    try {
      setError(null);
      const prefs = await getUserPreferences();
      setPreferences(prefs);
      const hasPrefs = !!prefs && prefs.genreIds.length > 0 && prefs.languageIds.length > 0;
      if (!hasPrefs) {
        setEditingPreferences(false);
        setShowPreferences(true);
        return;
      }
      const data = await fetchHome();
      setHome(data);
      loadBecause(data);
    } catch (err) {
      console.error('Failed to load home:', err);
      setError('Could not load audiobooks. Check your connection and try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [loadBecause]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePreferencesComplete = () => {
    setShowPreferences(false);
    setEditingPreferences(false);
    setLoading(true);
    load();
  };

  const openBook = (card: BookCardData, list: HomeBook[]) => {
    const found = list.find((b) => b.card.id === card.id);
    if (found) navigation.navigate('BookDetails', { book: found.book });
  };

  const seeAll = (sectionType: SectionType, title: string, genreId?: string, sourceBookId?: string) =>
    navigation.navigate('SectionList', {
      sectionType,
      title,
      languageId: preferences?.languageIds[0],
      genreId,
      sourceBookId,
    });

  const row = (title: string, list: HomeBook[], onSeeAll?: () => void) => (
    <RailSection
      title={title}
      actionLabel={onSeeAll ? 'See all' : undefined}
      onSeeAll={onSeeAll}
      data={list}
      keyExtractor={(b) => b.card.id}
      renderItem={({ item }) => (
        <BookCard book={item.card} paymentsEnabled={paymentsEnabled} onPress={(c) => openBook(c, list)} />
      )}
    />
  );

  const hasContent =
    !!home &&
    (home.continueListening.length > 0 ||
      home.featured.length > 0 ||
      home.newReleases.length > 0 ||
      home.genreSections.length > 0 ||
      because.length > 0);

  let body: React.ReactNode;
  if (loading) {
    body = (
      <View style={styles.skeletons}>
        {[0, 1].map((r) => (
          <View key={r} style={styles.skeletonRow}>
            <Skeleton width={140} height={20} />
            <View style={styles.skeletonCards}>
              {[0, 1, 2].map((c) => (
                <View key={c} style={styles.skeletonCard}>
                  <Skeleton width={128} height={128} />
                  <Skeleton width={110} height={14} />
                </View>
              ))}
            </View>
          </View>
        ))}
      </View>
    );
  } else if (error) {
    body = (
      <EmptyState icon="cloud-offline-outline" title="Something went wrong" message={error} actionLabel="Try again" onAction={() => { setLoading(true); load(); }} />
    );
  } else if (!hasContent) {
    body = (
      <EmptyState
        icon="library-outline"
        title="No audiobooks yet"
        message="Nothing matches your preferences right now. Try changing your genres."
        actionLabel="Update preferences"
        onAction={() => { setEditingPreferences(true); setShowPreferences(true); }}
      />
    );
  } else if (home) {
    body = (
      <View style={styles.rows}>
        {row('Continue Listening', home.continueListening, () => seeAll('continue-listening', 'Continue Listening'))}
        {row('Featured', home.featured, () => seeAll('featured', 'Featured'))}
        {row('Latest Releases', home.newReleases, () => seeAll('new-releases', 'Latest Releases'))}
        {home.genreSections.map((g) => (
          <React.Fragment key={g.id}>{row(g.title, g.books, () => seeAll('genre', g.title, g.id))}</React.Fragment>
        ))}
        {because.map((b) => (
          <React.Fragment key={b.sourceId}>
            {row(`Because you listened to ${b.sourceTitle}`, b.books, () => seeAll('because-you-listened', b.sourceTitle, undefined, b.sourceId))}
          </React.Fragment>
        ))}
        <View style={styles.explore}>
          <Button label="Explore all audiobooks" variant="outline" icon="compass-outline" onPress={() => navigation.navigate('Explore')} />
        </View>
      </View>
    );
  }

  return (
    <Screen
      header={{
        logo: true,
        title: 'Shrota',
        right: (
          <>
            <IconButton icon="notifications-outline" label="Notifications" badge={unread} onPress={() => (navigation as any).navigate('Notifications')} />
            <IconButton icon="options-outline" label="Edit preferences" onPress={() => { setEditingPreferences(true); setShowPreferences(true); }} />
          </>
        ),
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => { setRefreshing(true); load(); }}
          tintColor={color.accent}
          colors={[color.accent]}
        />
      }
    >
      {body}
      <PreferencesModal
        visible={showPreferences}
        onComplete={handlePreferencesComplete}
        onClose={() => { setShowPreferences(false); setEditingPreferences(false); }}
        initialGenreIds={preferences?.genreIds || []}
        initialLanguageIds={preferences?.languageIds || []}
        isEditing={editingPreferences}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  rows: { gap: space.xl, paddingTop: space.lg },
  explore: { paddingHorizontal: pagePadding },
  skeletons: { paddingTop: space.lg, gap: space.xl },
  skeletonRow: { gap: space.md, paddingHorizontal: pagePadding },
  skeletonCards: { flexDirection: 'row', gap: space.md },
  skeletonCard: { gap: space.sm },
});
