import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFeatureFlags } from '../context/FeatureFlagsContext';
import { getReviews } from '../services/reviewsApi';
import { space } from '../theme';
import { Card, Icon, Rating, Text } from '../ui';

export interface RatingsCardProps {
  bookId: string;
  onPress: () => void;
}

/** Average rating and count for a book; opens the full ratings & reviews page. Hidden while the `reviews` flag is off. */
export function RatingsCard({ bookId, onPress }: RatingsCardProps) {
  const enabled = useFeatureFlags().isEnabled('reviews');
  const [summary, setSummary] = useState<{ average: number | null; count: number } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    getReviews(bookId, 1, 1)
      .then((r) => alive && setSummary({ average: r.average, count: r.count }))
      .catch(() => alive && setSummary(null));
    return () => {
      alive = false;
    };
  }, [bookId, enabled]);

  if (!enabled) return null;
  const rated = summary && summary.count > 0 && summary.average != null;
  return (
    <Card onPress={onPress} accessibilityLabel="Ratings and reviews" style={styles.card}>
      <View style={styles.text}>
        <Text variant="bodyStrong">Ratings & reviews</Text>
        {rated ? (
          <View style={styles.row}>
            <Rating value={summary!.average!} starSize={16} />
            <Text variant="caption" color="muted">
              {summary!.average!.toFixed(1)} ({summary!.count})
            </Text>
          </View>
        ) : (
          <Text variant="caption" color="muted">
            No ratings yet. Be the first.
          </Text>
        )}
      </View>
      <Icon name="chevron-forward" size="sm" color="faint" />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  text: { flex: 1, gap: space.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
