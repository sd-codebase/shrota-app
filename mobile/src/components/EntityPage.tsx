import React from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useFeatureFlags } from '../context/FeatureFlagsContext';
import { AudioBook, SocialMedia } from '../types';
import { pagePadding, size, space } from '../theme';
import { Avatar, BookRow, EmptyState, IconButton, IconName, Screen, SectionHeader, Skeleton, Text, fromAudioBook } from '../ui';

export interface EntityPageProps {
  /** Shown in the top bar and as the heading. */
  name: string;
  imageUrl?: string | null;
  /** Bio (writer, narrator) or description (publisher, genre). */
  about?: string;
  social?: SocialMedia;
  loading: boolean;
  books: AudioBook[];
  onBack: () => void;
  onBookPress: (book: AudioBook) => void;
  onSeeAll: () => void;
}

const SOCIAL: { key: keyof SocialMedia; icon: IconName; label: string }[] = [
  { key: 'facebook', icon: 'logo-facebook', label: 'Facebook' },
  { key: 'instagram', icon: 'logo-instagram', label: 'Instagram' },
  { key: 'youtube', icon: 'logo-youtube', label: 'YouTube' },
  { key: 'x', icon: 'logo-twitter', label: 'X' },
];

/** The one page behind writers, narrators, publishers and genres: photo, name, about text, links and their books. */
export function EntityPage({ name, imageUrl, about, social, loading, books, onBack, onBookPress, onSeeAll }: EntityPageProps) {
  const paymentsEnabled = useFeatureFlags().isEnabled('payments');
  const links = SOCIAL.filter((s) => social?.[s.key]);

  return (
    <Screen header={{ title: name, onBack }}>
      {loading ? (
        <View style={styles.hero}>
          <Skeleton width={size.avatarHero} height={size.avatarHero} radiusSize={size.avatarHero / 2} />
          <Skeleton width="55%" height={24} />
          <Skeleton width="85%" height={14} />
        </View>
      ) : (
        <>
          <View style={styles.hero}>
            <Avatar name={name} imageUrl={imageUrl} diameter={size.avatarHero} />
            <Text variant="title" align="center">
              {name}
            </Text>
            {about ? (
              <Text variant="body" color="soft" align="center" style={styles.about}>
                {about}
              </Text>
            ) : null}
            {links.length > 0 ? (
              <View style={styles.links}>
                {links.map((s) => (
                  <IconButton
                    key={s.key}
                    icon={s.icon}
                    iconColor="accent"
                    variant="surface"
                    label={`${name} on ${s.label}`}
                    onPress={() => Linking.openURL(social![s.key]!).catch((e) => console.error('Failed to open URL:', e))}
                  />
                ))}
              </View>
            ) : null}
          </View>

          {books.length > 0 ? (
            <>
              <SectionHeader title="Books" actionLabel="See all" onAction={onSeeAll} />
              <View style={styles.books}>
                {books.map((b) => (
                  <BookRow key={b.id} book={fromAudioBook(b)} paymentsEnabled={paymentsEnabled} onPress={() => onBookPress(b)} />
                ))}
              </View>
            </>
          ) : (
            <EmptyState icon="library-outline" title="No books yet" message="Nothing has been published here yet." />
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: space.md, paddingHorizontal: pagePadding, paddingTop: space.xl, paddingBottom: space.md },
  about: { lineHeight: 22 },
  links: { flexDirection: 'row', gap: space.md, paddingTop: space.xs },
  books: { paddingHorizontal: pagePadding, gap: space.sm },
});
