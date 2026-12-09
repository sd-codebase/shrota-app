import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from '../theme';
import { BottomSheet } from './BottomSheet';
import { Chip } from './Chip';
import { ListGroup, ListRow } from './ListRow';

export interface ChipSummaryItem {
  label: string;
  /** Open the item's page. Omit for a plain entry. */
  onPress?: () => void;
}

export interface ChipSummaryProps {
  /** Sheet heading, e.g. "Genres". */
  title: string;
  items: ChipSummaryItem[];
}

/**
 * Display-only chips for a list that can be long (genres, writers, narrators): the first item, then "+N"
 * for the rest. "+N" opens a sheet with every item. One item shows just its chip.
 */
export function ChipSummary({ title, items }: ChipSummaryProps) {
  const [open, setOpen] = useState(false);
  if (items.length === 0) return null;
  const [first, ...rest] = items;
  return (
    <>
      <View style={styles.row}>
        <Chip label={first.label} onPress={first.onPress ?? (() => {})} style={styles.first} />
        {rest.length > 0 ? (
          <Chip
            label={`+${rest.length}`}
            onPress={() => setOpen(true)}
            style={styles.more}
            accessibilityLabel={`Show all ${items.length} ${title.toLowerCase()}`}
          />
        ) : null}
      </View>
      <BottomSheet visible={open} onClose={() => setOpen(false)} title={title}>
        <ListGroup>
          {items.map((item, i) => (
            <ListRow
              key={`${item.label}-${i}`}
              title={item.label}
              onPress={
                item.onPress
                  ? () => {
                      setOpen(false);
                      item.onPress?.();
                    }
                  : undefined
              }
            />
          ))}
        </ListGroup>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  first: { flexShrink: 1 },
  more: { flexShrink: 0 },
});
