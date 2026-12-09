import React from 'react';
import { FlatList, ListRenderItem, StyleSheet, View } from 'react-native';
import { pagePadding, space } from '../theme';
import { SectionHeader } from './SectionHeader';

export interface RailProps<T> {
  data: T[];
  renderItem: ListRenderItem<T>;
  keyExtractor: (item: T) => string;
}

/** A horizontally scrolling row of items with the standard page padding and gap. */
export function Rail<T>({ data, renderItem, keyExtractor }: RailProps<T>) {
  return (
    <FlatList
      horizontal
      data={data}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
      ItemSeparatorComponent={Separator}
      initialNumToRender={5}
      windowSize={5}
    />
  );
}

function Separator() {
  return <View style={styles.gap} />;
}

export interface RailSectionProps<T> extends RailProps<T> {
  title: string;
  actionLabel?: string;
  onSeeAll?: () => void;
}

/** SectionHeader + Rail in one: the standard "Title ........ See all" over a scrolling row. Hides itself when empty. */
export function RailSection<T>({ title, actionLabel, onSeeAll, data, ...rail }: RailSectionProps<T>) {
  if (data.length === 0) return null;
  return (
    <View>
      <SectionHeader title={title} actionLabel={actionLabel} onAction={onSeeAll} />
      <Rail data={data} {...rail} />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: pagePadding },
  gap: { width: space.md },
});
