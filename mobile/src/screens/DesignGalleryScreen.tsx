import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  Avatar, BookCard, BookCardData, BookRow, BottomSheet, Button, ButtonRow, Card, Chip, ChipRow, Dialog, EmptyState, ErrorState,
  IconButton, ListGroup, ListRow, MiniPlayerBar, PersonCard, ProgressBar, RailSection, Rating, Screen, SearchField,
  SectionHeader, Skeleton, Tag, Text, TextField, Toggle,
} from '../ui';
import { pagePadding, space } from '../theme';

/** Development only. Every design-system component in one place, to check the look on a device. */

const COVER = 'http://localhost:8000/files/thumbnail/' + encodeURIComponent('परचन-भरतच-इतहस.jpg');
const BOOKS: BookCardData[] = [
  { id: '1', title: 'प्राचीन भारताचा इतिहास', subtitle: 'डॉ. अनिल पाटील', coverUrl: COVER, accessType: 'free', progress: 0.45, durationSeconds: 15300 },
  { id: '2', title: 'शिवाजी कोण होता?', subtitle: 'गोविंद पानसरे', accessType: 'prime_only', durationSeconds: 9000 },
  { id: '3', title: 'अभंगवाणी | संत शेख महंमद', subtitle: 'सचिन चोभे', accessType: 'subscriber_only', durationSeconds: 4200 },
  { id: '4', title: 'Atomic Habits (Marathi)', subtitle: 'James Clear', owned: true, accessType: 'prime_only', durationSeconds: 30000 },
];

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.block}>
      <SectionHeader title={title} />
      <View style={styles.pad}>{children}</View>
    </View>
  );
}

export function DesignGalleryScreen() {
  const nav = useNavigation();
  const [chip, setChip] = useState<string | null>('all');
  const [sheet, setSheet] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [toggle, setToggle] = useState(true);
  const [rating, setRating] = useState(4);
  const [search, setSearch] = useState('');
  const [payments, setPayments] = useState(true);
  const noop = () => {};

  return (
    <Screen header={{ title: 'Design gallery', subtitle: 'Development only', onBack: () => nav.goBack(), right: <IconButton icon="notifications-outline" label="Notifications" badge={3} onPress={noop} /> }}>
      <Block title="Type">
        <Text variant="display">शिवाजी महाराज Display</Text>
        <Text variant="title">Title · शीर्षक</Text>
        <Text variant="heading">Heading · मथळा</Text>
        <Text variant="subtitle">Subtitle · उपशीर्षक</Text>
        <Text variant="body">Body: ऑडिओबुक ऐका, कधीही, कुठेही. Listen anytime, anywhere.</Text>
        <Text variant="body" color="muted">Muted body text for secondary information.</Text>
        <Text variant="caption" color="faint">Caption · 12 px</Text>
        <Text variant="label" color="muted">Label style</Text>
      </Block>

      <Block title="Buttons">
        <Button label="Primary action" onPress={noop} />
        <View style={styles.gap} />
        <Button label="Play" icon="play" onPress={noop} />
        <View style={styles.gap} />
        <ButtonRow>
          <Button label="Outline" variant="outline" onPress={noop} />
          <Button label="Secondary" variant="secondary" onPress={noop} />
        </ButtonRow>
        <View style={styles.gap} />
        <ButtonRow>
          <Button label="Delete" variant="danger" onPress={noop} />
          <Button label="Loading" loading onPress={noop} />
        </ButtonRow>
        <View style={styles.gap} />
        <ButtonRow>
          <Button label="Small" size="sm" onPress={noop} />
          <Button label="Ghost" variant="ghost" size="sm" onPress={noop} />
          <Button label="Disabled" disabled onPress={noop} />
        </ButtonRow>
        <View style={[styles.row, styles.gap]}>
          <IconButton icon="heart-outline" label="Favourite" onPress={noop} />
          <IconButton icon="share-social-outline" label="Share" variant="surface" onPress={noop} />
          <IconButton icon="play" label="Play" variant="accent" onPress={noop} />
          <Avatar name="प्रज्ञा" />
          <Avatar name="Shrota" />
        </View>
      </Block>

      <Block title="Chips and tags">
        <ChipRow
          inset={false}
          value={chip}
          onChange={setChip}
          options={[{ key: 'all', label: 'All' }, { key: 'history', label: 'इतिहास' }, { key: 'novel', label: 'कादंबरी' }, { key: 'bio', label: 'चरित्र' }, { key: 'self', label: 'Self-help' }]}
        />
        <View style={[styles.row, styles.gap]}>
          <Tag kind="free" />
          <Tag kind="prime" />
          <Tag kind="subscriber" />
          <Tag kind="owned" />
          <Tag kind="neutral" label="New" />
        </View>
      </Block>

      <Block title="Cards, rows, rails">
        <View style={[styles.row, styles.gap]}>
          <Text variant="bodyStrong">Payments on</Text>
          <Toggle value={payments} onValueChange={setPayments} label="Show payment badges" />
          <Text variant="caption" color="muted">(off hides every badge)</Text>
        </View>
      </Block>
      <RailSection title="Continue listening" actionLabel="See all" onSeeAll={noop} data={BOOKS} keyExtractor={(b) => b.id} renderItem={({ item }) => <BookCard book={item} onPress={noop} paymentsEnabled={payments} />} />
      <View style={[styles.pad, styles.listGap]}>
        <BookRow book={BOOKS[0]} onPress={noop} onPlay={noop} paymentsEnabled={payments} />
        <BookRow book={BOOKS[1]} onPress={noop} paymentsEnabled={payments} />
        <BookRow book={BOOKS[3]} onPress={noop} paymentsEnabled={payments} />
      </View>
      <RailSection title="Authors" data={['आचार्य अत्रे', 'पु. ल. देशपांडे', 'वि. स. खांडेकर', 'Sachin']} keyExtractor={(n) => n} renderItem={({ item }) => <PersonCard name={item} subtitle="12 books" onPress={noop} />} />

      <Block title="Inputs">
        <SearchField value={search} onChangeText={setSearch} placeholder="Search books, authors" />
        <View style={styles.gap} />
        <TextField label="Name" required placeholder="Your name" />
        <View style={styles.gap} />
        <TextField label="Mobile number" error="Enter a 10 digit number" defaultValue="98765" keyboardType="phone-pad" />
        <View style={styles.gap} />
        <TextField label="Message" multiline placeholder="Tell us what happened" helper="We usually reply within a day." />
        <View style={[styles.row, styles.gap]}>
          <Text variant="bodyStrong">Rate this book</Text>
          <Rating value={rating} onChange={setRating} starSize={24} />
        </View>
        <View style={styles.gap} />
        <ProgressBar value={0.6} />
      </Block>

      <Block title="Lists">
        <ListGroup title="Account">
          <ListRow icon="person-outline" title="Edit profile" subtitle="Name, language, genres" onPress={noop} />
          <ListRow icon="notifications-outline" title="Notifications" right={<Toggle value={toggle} onValueChange={setToggle} label="Notifications" />} />
          <ListRow icon="log-out-outline" title="Sign out" danger onPress={noop} />
        </ListGroup>
      </Block>

      <Block title="Feedback">
        <Card>
          <Text variant="subtitle">A card</Text>
          <Text variant="body" color="muted">Surface container with the standard radius.</Text>
        </Card>
        <View style={styles.gap} />
        <Skeleton height={20} width="60%" />
        <View style={styles.gap} />
        <Skeleton height={90} />
        <View style={styles.gap} />
        <ButtonRow>
          <Button label="Bottom sheet" variant="secondary" onPress={() => setSheet(true)} />
          <Button label="Dialog" variant="secondary" onPress={() => setDialog(true)} />
        </ButtonRow>
      </Block>
      <EmptyState icon="library-outline" title="Your library is empty" message="Books you start listening to will show up here." actionLabel="Browse books" onAction={noop} />
      <ErrorState offline onRetry={noop} />

      <View style={styles.mini}>
        <MiniPlayerBar title="अभंगवाणी | संत शेख महंमद" subtitle="प्रकरण ३" playing progress={0.4} onOpen={noop} onTogglePlay={noop} style={styles.miniPos} />
      </View>

      <BottomSheet visible={sheet} onClose={() => setSheet(false)} title="Playback speed">
        <ListGroup>
          {['0.75x', '1x', '1.25x', '1.5x', '2x'].map((s) => (
            <ListRow key={s} title={s} onPress={() => setSheet(false)} right={s === '1x' ? <Tag kind="neutral" label="Current" /> : null} />
          ))}
        </ListGroup>
      </BottomSheet>
      <Dialog visible={dialog} title="Sign out?" message="You will need to log in again with an OTP." cancel={{ label: 'Cancel', onPress: () => setDialog(false) }} confirm={{ label: 'Sign out', destructive: true, onPress: () => setDialog(false) }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { paddingBottom: space.sm },
  pad: { paddingHorizontal: pagePadding },
  gap: { height: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, flexWrap: 'wrap' },
  listGap: { gap: space.sm, marginTop: space.lg },
  mini: { paddingHorizontal: pagePadding, paddingTop: space.lg },
  miniPos: {},
});
