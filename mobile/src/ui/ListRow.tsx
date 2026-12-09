import React from 'react';
import { StyleSheet, View } from 'react-native';
import { color, radius, space } from '../theme';
import { Card } from './Card';
import { Divider } from './Divider';
import { Icon, IconName } from './Icon';
import { Text } from './Text';
import { Touchable } from './Touchable';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  icon?: IconName;
  /** Replaces the chevron: a Toggle, a value, a Tag... */
  right?: React.ReactNode;
  onPress?: () => void;
  /** Red text and icon, for sign out / delete. */
  danger?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
}

/** One line in a settings list, menu or sheet. Put several inside a ListGroup. */
export function ListRow({ title, subtitle, icon, right, onPress, danger, disabled, accessibilityLabel }: ListRowProps) {
  const body = (
    <View style={styles.row}>
      {icon ? <Icon name={icon} size="md" color={danger ? 'danger' : 'accent'} /> : null}
      <View style={styles.text}>
        <Text variant="bodyStrong" color={danger ? 'danger' : 'text'}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" color="muted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right !== undefined ? right : onPress ? <Icon name="chevron-forward" size="sm" color="faint" /> : null}
    </View>
  );
  if (!onPress) return body;
  return (
    <Touchable onPress={onPress} disabled={disabled} accessibilityLabel={accessibilityLabel ?? title}>
      {body}
    </Touchable>
  );
}

export interface ListGroupProps {
  /** Small uppercase heading above the group. */
  title?: string;
  children: React.ReactNode;
}

/** A titled card of rows with dividers between them. */
export function ListGroup({ title, children }: ListGroupProps) {
  const rows = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={styles.group}>
      {title ? (
        <Text variant="label" color="muted" style={styles.heading}>
          {title}
        </Text>
      ) : null}
      <Card padded={false} style={styles.card}>
        {rows.map((row, i) => (
          <View key={i}>
            {i > 0 ? <Divider /> : null}
            {row}
          </View>
        ))}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 52, paddingHorizontal: space.md + 2, paddingVertical: space.sm },
  text: { flex: 1 },
  group: { marginBottom: space.lg },
  heading: { paddingHorizontal: space.xs, paddingBottom: space.sm - 2 },
  card: { backgroundColor: color.surface, borderRadius: radius.md, overflow: 'hidden' },
});
