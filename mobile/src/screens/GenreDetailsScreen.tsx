import React, { useState, useEffect } from 'react';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { EntityPage } from '../components/EntityPage';
import { AudioBook, GenreDetailResponse, HomeStackParamList, RootStackParamList } from '../types';
import { fetchGenreById, fetchBooksByGenre } from '../services/api';
import { getThumbnailUrl } from '../config';
import { Analytics, AnalyticsEvents } from '../services/analytics';

type NavigationProp = NativeStackNavigationProp<RootStackParamList & HomeStackParamList>;
type RouteProps = RouteProp<HomeStackParamList, 'GenreDetails'>;

export function GenreDetailsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProps>();
  const { genreId, genreName } = route.params;

  const [entity, setEntity] = useState<GenreDetailResponse | null>(null);
  const [books, setBooks] = useState<AudioBook[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [entityData, booksData] = await Promise.all([fetchGenreById(genreId), fetchBooksByGenre(genreId, 5, 0)]);
        setEntity(entityData);
        setBooks(booksData);
      } catch (error) {
        console.error('Failed to load GenreDetails data:', error);
      } finally {
        setLoading(false);
      }
    })();
    Analytics.track(AnalyticsEvents.GENRE_VIEWED, { genre_id: genreId });
  }, [genreId]);

  return (
    <EntityPage
      name={entity?.name || genreName}
      imageUrl={entity?.thumbnail ? getThumbnailUrl(entity.thumbnail) : null}
      about={entity?.description}
      
      loading={loading}
      books={books}
      onBack={() => navigation.goBack()}
      onBookPress={(book) => navigation.navigate('BookDetails', { book })}
      onSeeAll={() => navigation.navigate('Explore', { genreId, title: genreName })}
    />
  );
}
