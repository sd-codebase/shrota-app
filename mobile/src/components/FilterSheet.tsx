import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { color, space } from '../theme';
import { BottomSheet, Button, ButtonRow, Checkbox, SearchField, Text, Touchable } from '../ui';
import { filterSingleLine, LIMITS } from '../utils/inputRules';

export interface FilterOption {
  id: string;
  name: string;
}

export interface FilterSectionDef {
  key: string;
  title: string;
  options: FilterOption[];
  /** Show a search box (long lists such as writers). */
  searchable?: boolean;
}

/** The chosen option ids per section key. */
export type FilterSelection = Record<string, string[]>;

export interface FilterSheetProps {
  visible: boolean;
  onClose: () => void;
  sections: FilterSectionDef[];
  value: FilterSelection;
  onApply: (value: FilterSelection) => void;
}

const VISIBLE_OPTIONS = 15;

/** Multi-select filter panel in a bottom sheet. Edits a draft; Apply commits it, closing discards it. */
export function FilterSheet({ visible, onClose, sections, value, onApply }: FilterSheetProps) {
  const [draft, setDraft] = useState<FilterSelection>(value);
  const [search, setSearch] = useState<Record<string, string>>({});

  // Start from the applied filters every time the sheet opens.
  useEffect(() => {
    if (visible) {
      setDraft(value);
      setSearch({});
    }
  }, [visible, value]);

  const toggle = (key: string, id: string) =>
    setDraft((d) => {
      const current = d[key] ?? [];
      return { ...d, [key]: current.includes(id) ? current.filter((x) => x !== id) : [...current, id] };
    });

  const footer = (
    <ButtonRow>
      <Button label="Clear all" variant="outline" onPress={() => setDraft({})} />
      <Button label="Apply filters" onPress={() => onApply(draft)} />
    </ButtonRow>
  );

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Filters" maxHeightRatio={0.9} footer={footer}>
        {sections.map((section) => {
          const selected = draft[section.key] ?? [];
          const query = (search[section.key] ?? '').trim().toLowerCase();
          const matches = query ? section.options.filter((o) => o.name.toLowerCase().includes(query)) : section.options;
          return (
            <View key={section.key} style={styles.section}>
              <View style={styles.sectionHead}>
                <Text variant="subtitle">
                  {section.title}
                  {selected.length > 0 ? <Text variant="subtitle" color="accent">{` (${selected.length})`}</Text> : null}
                </Text>
                {selected.length > 0 ? (
                  <Touchable onPress={() => setDraft((d) => ({ ...d, [section.key]: [] }))} accessibilityLabel={`Clear ${section.title}`} hitSlop={8}>
                    <Text variant="bodyStrong" color="accent">
                      Clear
                    </Text>
                  </Touchable>
                ) : null}
              </View>
              {section.searchable ? (
                <SearchField
                  value={search[section.key] ?? ''}
                  onChangeText={(t) => setSearch((s) => ({ ...s, [section.key]: filterSingleLine(t, LIMITS.search) }))}
                  placeholder={`Search ${section.title.toLowerCase()}`}
                />
              ) : null}
              {matches.length === 0 ? (
                <Text variant="body" color="muted" style={styles.none}>
                  No {section.title.toLowerCase()} found
                </Text>
              ) : (
                matches.slice(0, VISIBLE_OPTIONS).map((o) => (
                  <Checkbox key={o.id} checked={selected.includes(o.id)} onChange={() => toggle(section.key, o.id)}>
                    {o.name}
                  </Checkbox>
                ))
              )}
              {matches.length > VISIBLE_OPTIONS ? (
                <Text variant="caption" color="muted" style={styles.none}>
                  +{matches.length - VISIBLE_OPTIONS} more: use search to find them
                </Text>
              ) : null}
            </View>
          );
        })}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  section: { paddingVertical: space.md, gap: space.sm, borderBottomWidth: 1, borderBottomColor: color.border },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  none: { paddingVertical: space.xs },
});
