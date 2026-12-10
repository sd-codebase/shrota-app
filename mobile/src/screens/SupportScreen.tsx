import React, { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { createTicket, getTickets, SUBJECT_MAX, BODY_MAX, SUPPORT_CATEGORIES, SupportCategory, Ticket } from '../services/supportApi';
import { timeAgo } from '../utils/formatters';
import { pagePadding, space } from '../theme';
import { BottomSheet, Button, Card, ChipRow, EmptyState, ErrorState, IconButton, Screen, Skeleton, Tag, Text, TextField } from '../ui';
import { filterFreeText, filterSingleLine } from '../utils/inputRules';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Support'>;

const STATUS_LABEL: Record<string, string> = { open: 'Waiting for reply', answered: 'Replied', closed: 'Closed' };

export function SupportScreen() {
  const navigation = useNavigation<NavigationProp>();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [composing, setComposing] = useState(false);
  const [category, setCategory] = useState<SupportCategory>('general');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(false);
    try {
      setTickets(await getTickets());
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

  const openComposer = () => {
    setCategory('general');
    setSubject('');
    setMessage('');
    setFormError(null);
    setComposing(true);
  };

  const send = async () => {
    if (!subject.trim() || !message.trim()) {
      setFormError('Please add a subject and a message.');
      return;
    }
    setSending(true);
    try {
      const t = await createTicket(subject.trim(), category, message.trim());
      setComposing(false);
      navigation.navigate('SupportTicket', { ticketId: t.id });
    } catch (e: any) {
      setFormError(e?.detail || e?.message || 'Could not send your message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  let body: React.ReactNode;
  if (loading) {
    body = (
      <View style={styles.list}>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} height={80} />
        ))}
      </View>
    );
  } else if (error) {
    body = <ErrorState onRetry={() => { setLoading(true); load(); }} />;
  } else {
    body = (
      <FlatList
        data={tickets}
        keyExtractor={(t) => t.id}
        contentContainerStyle={[styles.list, tickets.length === 0 && styles.empty]}
        ItemSeparatorComponent={Gap}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState icon="help-buoy-outline" title="Need a hand?" message="Tell us what went wrong and we will reply here." actionLabel="Contact support" onAction={openComposer} />
        }
        renderItem={({ item }) => (
          <Card onPress={() => navigation.navigate('SupportTicket', { ticketId: item.id })} accessibilityLabel={`${item.subject}, ${STATUS_LABEL[item.status] ?? item.status}`} style={styles.ticket}>
            <Text variant="bodyStrong" numberOfLines={2}>
              {item.subject}
            </Text>
            <View style={styles.meta}>
              <Tag kind="neutral" label={STATUS_LABEL[item.status] ?? item.status} />
              <Text variant="caption" color="muted" style={styles.when}>
                {timeAgo(item.last_message_at)}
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
        title: 'Help & support',
        onBack: () => navigation.goBack(),
        right: tickets.length > 0 ? <IconButton icon="add" label="New message to support" onPress={openComposer} /> : undefined,
      }}
    >
      {body}
      <BottomSheet
        visible={composing}
        onClose={() => setComposing(false)}
        title="Contact support"
        footer={<Button label="Send" onPress={send} loading={sending} disabled={!subject.trim() || !message.trim()} />}
      >
        <View style={styles.form}>
          <ChipRow
            options={SUPPORT_CATEGORIES.map((c) => ({ key: c.key, label: c.label }))}
            value={category}
            onChange={setCategory}
            inset={false}
          />
          <TextField label="Subject" value={subject} onChangeText={(t) => setSubject(filterSingleLine(t, SUBJECT_MAX))} placeholder="What do you need help with?" maxLength={SUBJECT_MAX} />
          <TextField
            label="Message"
            value={message}
            onChangeText={(t) => setMessage(filterFreeText(t, BODY_MAX))}
            placeholder="Describe the problem"
            multiline
            maxLength={BODY_MAX}
            error={formError}
          />
        </View>
      </BottomSheet>
    </Screen>
  );
}

const Gap = () => <View style={{ height: space.sm }} />;

const styles = StyleSheet.create({
  list: { paddingHorizontal: pagePadding, paddingTop: space.md, paddingBottom: space.xxl * 3, gap: space.sm },
  empty: { flexGrow: 1, justifyContent: 'center' },
  ticket: { gap: space.sm },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  when: { flex: 1 },
  form: { gap: space.md, paddingBottom: space.md },
});
