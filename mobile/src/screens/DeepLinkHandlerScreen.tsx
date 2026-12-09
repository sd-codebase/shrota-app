import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CommonActions } from '@react-navigation/native';
import { RootStackParamList } from '../types';
import { color, space } from '../theme';
import { Screen, Text } from '../ui';
import { fetchBookById } from '../services/api';
import { Analytics } from '../services/analytics';

type DeepLinkHandlerScreenProps = NativeStackScreenProps<RootStackParamList, 'DeepLinkHandler'>;

export function DeepLinkHandlerScreen({ navigation, route }: DeepLinkHandlerScreenProps) {
  const { bookId } = route.params;
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleDeepLink = async () => {
      try {
        // Fetch book data
        const book = await fetchBookById(bookId);

        // Track book viewed via deeplink
        Analytics.trackBookViewed(book.id, 'deeplink');

        // Navigate to MainTabs with BookDetails screen
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [
              {
                name: 'MainTabs',
                state: {
                  routes: [
                    {
                      name: 'Home',
                      state: {
                        routes: [
                          { name: 'HomeMain' },
                          { name: 'BookDetails', params: { book } },
                        ],
                      },
                    },
                  ],
                },
              },
            ],
          })
        );
      } catch (err) {
        console.error('Failed to handle deep link:', err);
        setError('Unable to load this audiobook. It may have been removed or is not available.');

        // Fallback: navigate to main app after a delay
        setTimeout(() => {
          navigation.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [{ name: 'MainTabs' }],
            })
          );
        }, 2000);
      }
    };

    handleDeepLink();
  }, [bookId, navigation]);

  return (
    <Screen scroll={false}>
      <View style={styles.content}>
        {error ? (
          <>
            <Text variant="body" align="center">
              {error}
            </Text>
            <Text variant="caption" color="muted" align="center">
              Redirecting to home...
            </Text>
          </>
        ) : (
          <>
            <ActivityIndicator size="large" color={color.accent} />
            <Text variant="body" color="soft">
              Loading audiobook...
            </Text>
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.md, paddingHorizontal: space.xxl },
});
