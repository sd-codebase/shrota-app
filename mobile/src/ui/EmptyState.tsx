import React from 'react';
import { StyleSheet, View } from 'react-native';
import { color, radius, space } from '../theme';
import { Button } from './Button';
import { Icon, IconName } from './Icon';
import { Text } from './Text';

export interface EmptyStateProps {
  icon: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** Nothing to show here yet (empty library, no results, no notifications). Always say what to do next. */
export function EmptyState({ icon, title, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.circle}>
        <Icon name={icon} size="lg" color="accent" />
      </View>
      <Text variant="heading" align="center">
        {title}
      </Text>
      {message ? (
        <Text variant="body" color="muted" align="center" style={styles.message}>
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} fullWidth={false} style={styles.cta} /> : null}
    </View>
  );
}

export interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry: () => void;
  retryLabel?: string;
  /** Use the "no connection" wording and icon. */
  offline?: boolean;
}

/** Something failed to load. Offers a retry. */
export function ErrorState({ title, message, onRetry, retryLabel = 'Try again', offline = false }: ErrorStateProps) {
  return (
    <EmptyState
      icon={offline ? 'cloud-offline-outline' : 'alert-circle-outline'}
      title={title ?? (offline ? 'No connection' : 'Something went wrong')}
      message={message ?? (offline ? 'Check your internet and try again.' : 'We could not load this. Please try again.')}
      actionLabel={retryLabel}
      onAction={onRetry}
    />
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingHorizontal: space.huge - 8, paddingVertical: space.xxxl },
  circle: { width: 84, height: 84, borderRadius: radius.pill, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center', marginBottom: space.lg },
  message: { marginTop: space.xs + 2 },
  cta: { marginTop: space.xl, paddingHorizontal: space.xxxl, alignSelf: 'center' },
});
