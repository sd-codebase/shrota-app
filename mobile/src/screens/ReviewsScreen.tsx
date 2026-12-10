import React, { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { deleteReview, getReviews, saveReview, ReviewsResponse } from '../services/reviewsApi';
import { timeAgo } from '../utils/formatters';
import { pagePadding, space } from '../theme';
import { BottomSheet, Button, Card, Dialog, EmptyState, ErrorState, ProgressBar, Rating, Screen, Skeleton, Text, TextField } from '../ui';
import { filterFreeText } from '../utils/inputRules';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Reviews'>;

const MAX_TEXT = 1000;
const PER_PAGE = 20;

export function ReviewsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { bookId, bookTitle } = useRoute<RouteProp<RootStackParamList, 'Reviews'>>().params;
  const [data, setData] = useState<ReviewsResponse | null>(null);
  const [items, setItems] = useState<ReviewsResponse['items']>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);

  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(async () => {
    setError(false);
    try {
      const res = await getReviews(bookId, 1, PER_PAGE);
      setData(res);
      setItems(res.items);
      setPage(1);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [bookId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const loadMore = async () => {
    if (!data || loadingMore || items.length >= data.total_with_text) return;
    setLoadingMore(true);
    try {
      const res = await getReviews(bookId, page + 1, PER_PAGE);
      setItems((prev) => [...prev, ...res.items]);
      setPage(page + 1);
    } catch {
      // the next scroll tries again
    } finally {
      setLoadingMore(false);
    }
  };

  const openEditor = () => {
    setRating(data?.my_review?.rating ?? 0);
    setText(data?.my_review?.text ?? '');
    setFormError(null);
    setEditing(true);
  };

  const save = async () => {
    if (rating < 1) {
      setFormError('Choose a star rating first.');
      return;
    }
    setSaving(true);
    try {
      await saveReview(bookId, rating, text);
      setEditing(false);
      await load();
    } catch (e: any) {
      setFormError(e?.detail || e?.message || 'Could not save your review. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setConfirmDelete(false);
    setEditing(false);
    try {
      await deleteReview(bookId);
    } finally {
      load();
    }
  };

  const total = data?.count ?? 0;

  const header = data ? (
    <View style={styles.summary}>
      <View style={styles.score}>
        <Text variant="display">{data.average != null ? data.average.toFixed(1) : '–'}</Text>
        <Rating value={data.average ?? 0} starSize={20} />
        <Text variant="caption" color="muted">
          {total === 0 ? 'No ratings yet' : `${total} rating${total === 1 ? '' : 's'}`}
        </Text>
      </View>
      <View style={styles.bars}>
        {[5, 4, 3, 2, 1].map((n) => (
          <View key={n} style={styles.barRow}>
            <Text variant="caption" color="muted" style={styles.barLabel}>
              {n}
            </Text>
            <ProgressBar value={total ? (data.distribution[String(n)] ?? 0) / total : 0} style={styles.bar} />
          </View>
        ))}
      </View>
    </View>
  ) : null;

  const mine = data?.my_review;
  const cta = data ? (
    <View style={styles.cta}>
      {mine ? (
        <Card style={styles.mine}>
          <Text variant="label" color="muted">
            Your review
          </Text>
          <Rating value={mine.rating} />
          {mine.text ? <Text variant="body">{mine.text}</Text> : null}
          <Button label="Edit your review" variant="outline" size="sm" fullWidth={false} onPress={openEditor} />
        </Card>
      ) : data.can_review ? (
        <Button label="Rate this book" icon="star-outline" onPress={openEditor} />
      ) : (
        <Text variant="caption" color="muted" align="center">
          Listen to the book for a minute to rate it.
        </Text>
      )}
    </View>
  ) : null;

  let body: React.ReactNode;
  if (loading) {
    body = (
      <View style={styles.list}>
        <Skeleton height={120} />
        <Skeleton height={72} />
        <Skeleton height={72} />
      </View>
    );
  } else if (error) {
    body = <ErrorState onRetry={() => { setLoading(true); load(); }} />;
  } else {
    body = (
      <FlatList
        data={items.filter((r) => !r.is_mine)}
        keyExtractor={(r) => r.id}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={Gap}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            {header}
            {cta}
          </>
        }
        ListEmptyComponent={
          total === 0 ? <EmptyState icon="chatbubble-outline" title="No reviews yet" message="Be the first to share what you thought." /> : null
        }
        ListFooterComponent={loadingMore ? <Skeleton height={72} /> : null}
        renderItem={({ item }) => (
          <Card style={styles.review}>
            <View style={styles.reviewHead}>
              <Text variant="bodyStrong">{item.reviewer}</Text>
              <Text variant="caption" color="muted">
                {timeAgo(item.created_at)}
              </Text>
            </View>
            <Rating value={item.rating} starSize={14} />
            {item.text ? <Text variant="body" color="soft">{item.text}</Text> : null}
          </Card>
        )}
      />
    );
  }

  return (
    <Screen scroll={false} header={{ title: 'Ratings & reviews', subtitle: bookTitle, onBack: () => navigation.goBack() }}>
      {body}
      <BottomSheet
        visible={editing}
        onClose={() => setEditing(false)}
        title={mine ? 'Edit your review' : 'Rate this book'}
        footer={
          <View style={styles.footer}>
            <Button label="Save" onPress={save} loading={saving} disabled={rating < 1} />
            {mine ? <Button label="Delete my review" variant="ghost" size="sm" onPress={() => setConfirmDelete(true)} /> : null}
          </View>
        }
      >
        <View style={styles.form}>
          <View style={styles.stars}>
            <Rating value={rating} onChange={setRating} starSize={36} />
          </View>
          <TextField
            label="Your review (optional)"
            value={text}
            onChangeText={(t) => setText(filterFreeText(t, MAX_TEXT))}
            placeholder="What did you think of this book?"
            multiline
            maxLength={MAX_TEXT}
            error={formError}
            helper={`${text.length}/${MAX_TEXT}`}
          />
        </View>
      </BottomSheet>
      <Dialog
        visible={confirmDelete}
        title="Delete your review?"
        message="Your rating and review will be removed."
        cancel={{ label: 'Cancel', onPress: () => setConfirmDelete(false) }}
        confirm={{ label: 'Delete', onPress: remove, destructive: true }}
      />
    </Screen>
  );
}

const Gap = () => <View style={{ height: space.sm }} />;

const styles = StyleSheet.create({
  list: { paddingHorizontal: pagePadding, paddingTop: space.md, paddingBottom: space.xxl * 3, gap: space.sm },
  summary: { flexDirection: 'row', alignItems: 'center', gap: space.xl, paddingVertical: space.md },
  score: { alignItems: 'center', gap: space.xs },
  bars: { flex: 1, gap: space.xs },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  barLabel: { width: 12 },
  bar: { flex: 1 },
  cta: { paddingBottom: space.md },
  mine: { gap: space.sm, alignItems: 'flex-start' },
  review: { gap: space.xs },
  reviewHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  form: { gap: space.lg, paddingBottom: space.md },
  stars: { alignItems: 'center' },
  footer: { gap: space.xs },
});
