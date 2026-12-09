import React, { useEffect, useRef } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import { color, palette, radius, space } from '../theme';
import { Text } from '../ui';
import { useAuth } from '../context/AuthContext';
import { RootStackParamList } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// How long the branded screen is held before moving on. Campaign content
// is carried by the app-open ad that follows, not by this screen.
const SPLASH_DURATION_MS = 1000;

export function SplashScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { isAuthenticated, isLoading, checkAuth } = useAuth();

  const navigatedRef = useRef(false);

  const navigateOnward = React.useCallback(async () => {
    if (navigatedRef.current) return;
    navigatedRef.current = true;

    if (isLoading) {
      // Auth state not ready yet — wait briefly and retry rather than
      // guessing where to send the user.
      navigatedRef.current = false;
      setTimeout(navigateOnward, 150);
      return;
    }

    if (isAuthenticated) {
      const isValid = await checkAuth();
      navigation.reset({ index: 0, routes: [{ name: isValid ? 'MainTabs' : 'Login' }] });
    } else {
      navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
    }
  }, [isLoading, isAuthenticated, navigation, checkAuth]);

  useEffect(() => {
    const timer = setTimeout(navigateOnward, SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, [navigateOnward]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor={color.backgroundDeep} />

      <View style={styles.logoWrapper} accessible accessibilityLabel="Shrota">
        <Image source={require('../../assets/logo-mark.png')} style={styles.logo} contentFit="contain" />
      </View>
      <Text variant="display" style={styles.title}>
        Shrota
      </Text>
      <Text variant="bodyLarge" color="muted" align="center">
        Listen to stories that inspire
      </Text>
      <ActivityIndicator size="large" color={color.accent} style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: color.backgroundDeep, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xxl },
  logoWrapper: { width: 112, height: 112, borderRadius: radius.pill, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  logo: { width: 92, height: 92 },
  title: { marginTop: space.lg, marginBottom: space.xs },
  loader: { marginTop: space.huge },
});
