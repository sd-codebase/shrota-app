import React, { useState, useEffect } from 'react';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { EntityPage } from '../components/EntityPage';
import { AudioBook, PublicationDetailResponse, HomeStackParamList, RootStackParamList } from '../types';
import { fetchPublicationById, fetchBooksByPublisher } from '../services/api';
import { getThumbnailUrl } from '../config';
import { Analytics, AnalyticsEvents } from '../services/analytics';

type NavigationProp = NativeStackNavigationProp<RootStackParamList & HomeStackParamList>;
type RouteProps = RouteProp<HomeStackParamList, 'PublicationDetails'>;

export function PublicationDetailsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProps>();
  const { publicationId, publicationName } = route.params;

  const [entity, setEntity] = useState<PublicationDetailResponse | null>(null);
  const [books, setBooks] = useState<AudioBook[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [entityData, booksData] = await Promise.all([fetchPublicationById(publicationId), fetchBooksByPublisher(publicationId, 5, 0)]);
        setEntity(entityData);
        setBooks(booksData);
      } catch (error) {
        console.error('Failed to load PublicationDetails data:', error);
      } finally {
        setLoading(false);
      }
    })();
    Analytics.track(AnalyticsEvents.PUBLICATION_VIEWED, { publication_id: publicationId });
  }, [publicationId]);

  return (
    <EntityPage
      name={entity?.name || publicationName}
      imageUrl={entity?.photo ? getThumbnailUrl(entity.photo) : null}
      about={entity?.description}
      
      loading={loading}
      books={books}
      onBack={() => navigation.goBack()}
      onBookPress={(book) => navigation.navigate('BookDetails', { book })}
      onSeeAll={() => navigation.navigate('Explore', { publisherId: publicationId, title: `Books by ${publicationName}` })}
    />
  );
}
