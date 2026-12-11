import React, { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { getPurchaseHistory, PurchaseHistoryItem } from '../services/paymentsApi';
import { pagePadding, space } from '../theme';
import { fetchBookById } from '../services/api';
import { Card, Dialog, EmptyState, ErrorState, Screen, Skeleton, Tag, Text } from '../ui';
import type { TagKind } from '../ui/Tag';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Purchases'>;

const PER_PAGE = 20;

const formatDay = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** What to show on the right of a purchase: a green "owned" tick or a plain grey word. */
function statusTag(item: PurchaseHistoryItem): { kind: TagKind; label: string } {
  const now = Date.now();
  const ends = item.expires_at ? new Date(item.expires_at).getTime() : null;
  switch (item.status) {
    case 'purchased':
      return { kind: 'owned', label: 'Owned' };
    case 'active':
      return { kind: 'owned', label: 'Active' };
    case 'grace_period':
      return { kind: 'neutral', label: 'Payment due' };
    case 'canceled':
      return ends && ends > now ? { kind: 'owned', label: 'Ends soon' } : { kind: 'neutral', label: 'Ended' };
    case 'on_hold':
    case 'paused':
      return { kind: 'neutral', label: 'On hold' };
    case 'pending':
      return { kind: 'neutral', label: 'Pending' };
    case 'refunded':
      return { kind: 'neutral', label: 'Refunded' };
    default:
      return { kind: 'neutral', label: 'Ended' };
  }
}

function subtitleFor(item: PurchaseHistoryItem): string {
  const price = item.price != null ? ` · ₹${item.price}` : '';
  const bought = `Bought on ${formatDay(item.purchased_at)}${price}`;
  if (item.kind === 'subscription' && item.expires_at && item.status !== 'refunded') {
    const ends = new Date(item.expires_at).getTime() > Date.now();
    return `${bought} · ${item.status === 'active' ? 'Renews' : ends ? 'Ends' : 'Ended'} ${formatDay(item.expires_at)}`;
  }
  return bought;
}

/** Everything this listener has bought: Prime books (kept forever) and subscription payments. */
export function PurchasesScreen() {
  const navigation = useNavigation<NavigationProp>();
  const [items, setItems] = useState<PurchaseHistoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [opening, setOpening] = useState(false);
  const [openFailed, setOpenFailed] = useState(false);

  const load = useCallback(async () => {
    setError(false);
    try {
      const res = await getPurchaseHistory(1, PER_PAGE);
      setItems(res.items);
      setTotal(res.total);
      setPage(1);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const loadMore = async () => {
    if (loadingMore || items.length >= total) return;
    setLoadingMore(true);
    try {
      const res = await getPurchaseHistory(page + 1, PER_PAGE);
      setItems((prev) => [...prev, ...res.items]);
      setPage(page + 1);
    } catch {
      // Keep what is already shown; scrolling again retries.
    } finally {
      setLoadingMore(false);
    }
  };

  const openBook = async (bookId: string) => {
    if (opening) return;
    setOpening(true);
    try {
      const book = await fetchBookById(bookId);
      (navigation as any).navigate('MainTabs', { screen: 'Home', params: { screen: 'BookDetails', params: { book } } });
    } catch {
      setOpenFailed(true);
    } finally {
      setOpening(false);
    }
  };

  let body: React.ReactNode;
  if (loading) {
    body = (
      <View style={styles.list}>
        <Skeleton height={72} />
        <Skeleton height={72} />
        <Skeleton height={72} />
      </View>
    );
  } else if (error) {
    body = <ErrorState onRetry={() => { setLoading(true); load(); }} />;
  } else {
    body = (
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={styles.gap} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          <EmptyState icon="receipt-outline" title="No purchases yet" message="Audiobooks and subscriptions you buy will appear here." />
        }
        ListFooterComponent={loadingMore ? <Skeleton height={72} /> : null}
        renderItem={({ item }) => {
          const tag = statusTag(item);
          return (
            <Card
              onPress={item.book_id ? () => openBook(item.book_id as string) : undefined}
              accessibilityLabel={`${item.title}, ${tag.label}`}
              style={styles.card}
            >
              <View style={styles.text}>
                <Text variant="bodyStrong" numberOfLines={2}>
                  {item.title}
                </Text>
                <Text variant="caption" color="muted">
                  {subtitleFor(item)}
                </Text>
              </View>
              <Tag kind={tag.kind} label={tag.label} />
            </Card>
          );
        }}
      />
    );
  }

  return (
    <Screen scroll={false} header={{ title: 'My purchases', onBack: () => navigation.goBack() }}>
      {body}
      <Dialog
        visible={openFailed}
        title="Could not open this audiobook"
        message="It may have been removed or is not available right now."
        confirm={{ label: 'OK', onPress: () => setOpenFailed(false) }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: pagePadding, gap: space.md },
  gap: { height: space.md },
  card: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  text: { flex: 1, gap: space.xs },
});
