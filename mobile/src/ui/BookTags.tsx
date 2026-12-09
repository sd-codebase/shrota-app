import React from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from '../theme';
import { Tag, TagKind } from './Tag';

/** How a book is sold, as the server sends it. */
export type AccessType = 'free' | 'subscriber_only' | 'prime_only';

export interface BookTagsProps {
  accessType?: AccessType;
  /** The listener has bought this Prime book. */
  owned?: boolean;
  /** The `payments` feature flag. With it off no badge is shown at all. */
  paymentsEnabled: boolean;
}

/** The single rule for which badge a book shows. Use this everywhere instead of choosing tags by hand. */
export function bookTagKind({ accessType, owned, paymentsEnabled }: BookTagsProps): TagKind | null {
  if (!paymentsEnabled) return null;
  if (owned) return 'owned';
  if (accessType === 'prime_only') return 'prime';
  if (accessType === 'subscriber_only') return 'subscriber';
  return 'free';
}

export function BookTags(props: BookTagsProps) {
  const kind = bookTagKind(props);
  if (!kind) return null;
  return (
    <View style={styles.row}>
      <Tag kind={kind} />
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: space.xs, marginTop: space.xs } });
