import React, { useState, useEffect } from 'react';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { EntityPage } from '../components/EntityPage';
import { AudioBook, AuthorDetailResponse, HomeStackParamList, RootStackParamList } from '../types';
import { fetchAuthorById, fetchBooksByAuthor } from '../services/api';
import { getThumbnailUrl } from '../config';
import { Analytics, AnalyticsEvents } from '../services/analytics';

type NavigationProp = NativeStackNavigationProp<RootStackParamList & HomeStackParamList>;
type RouteProps = RouteProp<HomeStackParamList, 'AuthorDetails'>;

export function AuthorDetailsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProps>();
  const { authorId, authorName } = route.params;

  const [entity, setEntity] = useState<AuthorDetailResponse | null>(null);
  const [books, setBooks] = useState<AudioBook[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [entityData, booksData] = await Promise.all([fetchAuthorById(authorId), fetchBooksByAuthor(authorId, 5, 0)]);
        setEntity(entityData);
        setBooks(booksData);
      } catch (error) {
        console.error('Failed to load AuthorDetails data:', error);
      } finally {
        setLoading(false);
      }
    })();
    Analytics.track(AnalyticsEvents.AUTHOR_VIEWED, { author_id: authorId });
  }, [authorId]);

  return (
    <EntityPage
      name={entity?.name || authorName}
      imageUrl={entity?.photo ? getThumbnailUrl(entity.photo) : null}
      about={entity?.bio}
      social={entity?.social_media}
      loading={loading}
      books={books}
      onBack={() => navigation.goBack()}
      onBookPress={(book) => navigation.navigate('BookDetails', { book })}
      onSeeAll={() => navigation.navigate('Explore', { authorId, title: `Books by ${authorName}` })}
    />
  );
}
