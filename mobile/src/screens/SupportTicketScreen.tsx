import React, { useCallback, useRef, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { closeTicket, getTicket, replyToTicket, BODY_MAX, TicketDetail } from '../services/supportApi';
import { timeAgo } from '../utils/formatters';
import { color, pagePadding, radius, space } from '../theme';
import { Button, Dialog, ErrorState, IconButton, Screen, Skeleton, Text, TextField } from '../ui';
import { filterFreeText } from '../utils/inputRules';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'SupportTicket'>;

export function SupportTicketScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { ticketId } = useRoute<RouteProp<RootStackParamList, 'SupportTicket'>>().params;
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [error, setError] = useState(false);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const list = useRef<FlatList>(null);

  const load = useCallback(async () => {
    setError(false);
    try {
      setTicket(await getTicket(ticketId));
    } catch {
      setError(true);
    }
  }, [ticketId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const send = async () => {
    const text = reply.trim();
    if (!text) return;
    setSending(true);
    try {
      setTicket(await replyToTicket(ticketId, text));
      setReply('');
    } catch (e: any) {
      setNotice(e?.detail || e?.message || 'Could not send your reply. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const close = async () => {
    setConfirmClose(false);
    try {
      await closeTicket(ticketId);
      await load();
    } catch (e: any) {
      setNotice(e?.detail || e?.message || 'Could not close this ticket.');
    }
  };

  const closed = ticket?.status === 'closed';

  let body: React.ReactNode;
  if (error) {
    body = <ErrorState onRetry={load} />;
  } else if (!ticket) {
    body = (
      <View style={styles.thread}>
        <Skeleton height={64} />
        <Skeleton height={64} />
      </View>
    );
  } else {
    body = (
      <>
        <FlatList
          ref={list}
          data={ticket.messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.thread}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
          renderItem={({ item }) => {
            const mine = item.sender === 'user';
            return (
              <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                <Text variant="caption" color={mine ? 'onAccent' : 'muted'}>
                  {mine ? 'You' : 'Shrota support'} · {timeAgo(item.created_at)}
                </Text>
                <Text variant="body" color={mine ? 'onAccent' : 'text'}>
                  {item.body}
                </Text>
              </View>
            );
          }}
        />
        {closed ? (
          <View style={styles.composer}>
            <Text variant="caption" color="muted" align="center">
              This ticket is closed. Open a new one if you still need help.
            </Text>
          </View>
        ) : (
          <View style={styles.composer}>
            <View style={styles.input}>
              <TextField value={reply} onChangeText={(t) => setReply(filterFreeText(t, BODY_MAX))} placeholder="Write a reply" multiline compact maxLength={BODY_MAX} accessibilityLabel="Your reply" />
            </View>
            <Button label="Send" fullWidth={false} onPress={send} loading={sending} disabled={!reply.trim()} />
          </View>
        )}
      </>
    );
  }

  return (
    <Screen
      scroll={false}
      header={{
        title: ticket?.subject ?? 'Support',
        onBack: () => navigation.goBack(),
        right: ticket && !closed ? <IconButton icon="checkmark-done-outline" label="Close this ticket" onPress={() => setConfirmClose(true)} /> : undefined,
      }}
    >
      {body}
      <Dialog visible={notice !== null} title="Support" message={notice ?? ''} confirm={{ label: 'OK', onPress: () => setNotice(null) }} />
      <Dialog
        visible={confirmClose}
        title="Close this ticket?"
        message="You will not be able to reply any more. You can always open a new ticket."
        cancel={{ label: 'Cancel', onPress: () => setConfirmClose(false) }}
        confirm={{ label: 'Close ticket', onPress: close }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  thread: { padding: pagePadding, gap: space.sm },
  bubble: { maxWidth: '85%', gap: space.xs, padding: space.md, borderRadius: radius.md },
  mine: { alignSelf: 'flex-end', backgroundColor: color.accent },
  theirs: { alignSelf: 'flex-start', backgroundColor: color.surface },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, padding: pagePadding, paddingBottom: pagePadding + space.lg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.border },
  input: { flex: 1 },
});
