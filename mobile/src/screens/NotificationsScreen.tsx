import React, { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { fetchBookById } from '../services/api';
import { getInbox, markAllRead, markRead, InboxItem } from '../services/inboxApi';
import { getThumbnailUrl } from '../config';
import { timeAgo } from '../utils/formatters';
import { color, pagePadding, radius, space } from '../theme';
import { Card, Dialog, EmptyState, ErrorState, IconButton, Screen, Skeleton, Text } from '../ui';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const PER_PAGE = 20;

export function NotificationsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const [items, setItems] = useState<InboxItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(false);
    try {
      const res = await getInbox(1, PER_PAGE);
      setItems(res.items);
      setUnread(res.unread_count);
      setPage(1);
      setHasMore(res.items.length < res.total);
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
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const res = await getInbox(page + 1, PER_PAGE);
      setItems((prev) => [...prev, ...res.items]);
      setPage(page + 1);
      setHasMore(items.length + res.items.length < res.total);
    } catch {
      // keep what we have; the next scroll tries again
    } finally {
      setLoadingMore(false);
    }
  };

  const open = async (item: InboxItem) => {
    if (!item.is_read) {
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, is_read: true } : i)));
      setUnread((n) => Math.max(0, n - 1));
      markRead(item.id).catch(() => {});
    }
    if (!item.book_id) return;
    try {
      const book = await fetchBookById(item.book_id);
      (navigation as any).navigate('MainTabs', { screen: 'Home', params: { screen: 'BookDetails', params: { book } } });
    } catch {
      setNotice('This audiobook is no longer available.');
    }
  };

  const readAll = async () => {
    setItems((prev) => prev.map((i) => ({ ...i, is_read: true })));
    setUnread(0);
    markAllRead().catch(() => load());
  };

  let body: React.ReactNode;
  if (loading) {
    body = (
      <View style={styles.list}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height={88} />
        ))}
      </View>
    );
  } else if (error) {
    body = <ErrorState onRetry={() => { setLoading(true); load(); }} />;
  } else {
    body = (
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={[styles.list, items.length === 0 && styles.empty]}
        ItemSeparatorComponent={Gap}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<EmptyState icon="notifications-outline" title="No notifications yet" message="New releases and updates from Shrota will show up here." />}
        ListFooterComponent={loadingMore ? <Skeleton height={88} /> : null}
        renderItem={({ item }) => (
          <Card onPress={() => open(item)} accessibilityLabel={`${item.is_read ? '' : 'New. '}${item.title}`} style={styles.card}>
            {item.image_url ? <Image source={{ uri: getThumbnailUrl(item.image_url) }} style={styles.image} contentFit="cover" /> : null}
            <View style={styles.text}>
              <View style={styles.titleRow}>
                {!item.is_read ? <View style={styles.dot} /> : null}
                <Text variant="bodyStrong" numberOfLines={2} style={styles.title}>
                  {item.title}
                </Text>
              </View>
              <Text variant="body" color="soft" numberOfLines={3}>
                {item.body}
              </Text>
              <Text variant="caption" color="muted">
                {timeAgo(item.created_at)}
              </Text>
            </View>
          </Card>
        )}
      />
    );
  }

  return (
    <Screen
      scroll={false}
      header={{
        title: 'Notifications',
        onBack: () => navigation.goBack(),
        right: unread > 0 ? <IconButton icon="checkmark-done-outline" label="Mark all as read" onPress={readAll} /> : undefined,
      }}
    >
      {body}
      <Dialog visible={notice !== null} title="Notification" message={notice ?? ''} confirm={{ label: 'OK', onPress: () => setNotice(null) }} />
    </Screen>
  );
}

const Gap = () => <View style={{ height: space.sm }} />;

const styles = StyleSheet.create({
  list: { paddingHorizontal: pagePadding, paddingTop: space.md, paddingBottom: space.xxl * 3, gap: space.sm },
  empty: { flexGrow: 1, justifyContent: 'center' },
  card: { flexDirection: 'row', gap: space.md },
  image: { width: 56, height: 56, borderRadius: radius.sm, backgroundColor: color.surfaceRaised },
  text: { flex: 1, gap: space.xs },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  title: { flex: 1 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.accent },
});
