import React, { createRef, useRef, useState, useEffect } from 'react';
import { View, StyleSheet, BackHandler, ToastAndroid, Platform } from 'react-native';
import { NavigationContainer, NavigationContainerRef, LinkingOptions, NavigationState, DarkTheme } from '@react-navigation/native';
import * as NavigationBar from 'expo-navigation-bar';
import * as SystemUI from 'expo-system-ui';
import { color } from '../theme';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { SplashScreen } from '../screens/SplashScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { OTPVerificationScreen } from '../screens/OTPVerificationScreen';
import { BooksScreen } from '../screens/BooksScreen';
import { BookDetailsScreen } from '../screens/BookDetailsScreen';
import { SectionListScreen } from '../screens/SectionListScreen';
import { ExploreScreen } from '../screens/ExploreScreen';
import { DownloadsScreen } from '../screens/DownloadsScreen';
import { PlayerScreen } from '../screens/PlayerScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { AuthorDetailsScreen } from '../screens/AuthorDetailsScreen';
import { ArtistDetailsScreen } from '../screens/ArtistDetailsScreen';
import { PublicationDetailsScreen } from '../screens/PublicationDetailsScreen';
import { GenreDetailsScreen } from '../screens/GenreDetailsScreen';
import { SupportScreen } from '../screens/SupportScreen';
import { SupportTicketScreen } from '../screens/SupportTicketScreen';
import { ReviewsScreen } from '../screens/ReviewsScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { DeepLinkHandlerScreen } from '../screens/DeepLinkHandlerScreen';
import { SubscriptionScreen } from '../screens/SubscriptionScreen';
import { PurchasesScreen } from '../screens/PurchasesScreen';
import { DesignGalleryScreen } from '../screens/DesignGalleryScreen';
import { RootStackParamList, MainTabParamList, AppOpenAd } from '../types';
import { useTheme } from '../context/ThemeContext';
import { Analytics, AnalyticsEvents } from '../services/analytics';
import { fetchActiveAppOpenAd } from '../services/api';
import { getAppOpenAdUrl } from '../config';
import { AppOpenAdOverlay } from '../components/AppOpenAdOverlay';
import { MiniPlayer } from '../components/MiniPlayer';
import { usePlayerStore } from '../stores/playerStore';
import { FloatingTabBar, TabItem, useFloatingChromeHeight } from '../ui';

// Helper to get the current route name from navigation state
function getActiveRouteName(state: NavigationState | undefined): string | undefined {
  if (!state) return undefined;

  const route = state.routes[state.index];

  // If the route has a nested state, recurse into it
  if (route.state) {
    return getActiveRouteName(route.state as NavigationState);
  }

  return route.name;
}

// Deep linking configuration
const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['shrota://', 'https://shrota.in'],
  config: {
    screens: {
      DeepLinkHandler: 'book/:bookId',
      ...(__DEV__ ? { DesignGallery: 'dev/gallery' } : {}),
    },
  },
};

// Navigation reference for use outside React components
export const navigationRef = createRef<NavigationContainerRef<RootStackParamList>>();

export function navigate<RouteName extends keyof RootStackParamList>(
  name: RouteName,
  params?: RootStackParamList[RouteName]
) {
  navigationRef.current?.navigate(name as any, params as any);
}

const RootStack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

// Stack navigator for Home tab
const HomeStack = createNativeStackNavigator();
function HomeStackScreen() {
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false }}>
      <HomeStack.Screen name="HomeMain" component={BooksScreen} />
      <HomeStack.Screen name="BookDetails" component={BookDetailsScreen} />
      <HomeStack.Screen name="SectionList" component={SectionListScreen} />
      <HomeStack.Screen name="Explore" component={ExploreScreen} />
      <HomeStack.Screen name="AuthorDetails" component={AuthorDetailsScreen} />
      <HomeStack.Screen name="ArtistDetails" component={ArtistDetailsScreen} />
      <HomeStack.Screen name="PublicationDetails" component={PublicationDetailsScreen} />
      <HomeStack.Screen name="GenreDetails" component={GenreDetailsScreen} />
    </HomeStack.Navigator>
  );
}

// Stack navigator for Bookshelf tab
const BookshelfStack = createNativeStackNavigator();
function BookshelfStackScreen() {
  return (
    <BookshelfStack.Navigator screenOptions={{ headerShown: false }}>
      <BookshelfStack.Screen name="BookshelfMain" component={DownloadsScreen} />
      <BookshelfStack.Screen name="BookDetails" component={BookDetailsScreen} />
      <BookshelfStack.Screen name="Explore" component={ExploreScreen} />
      <BookshelfStack.Screen name="AuthorDetails" component={AuthorDetailsScreen} />
      <BookshelfStack.Screen name="ArtistDetails" component={ArtistDetailsScreen} />
      <BookshelfStack.Screen name="PublicationDetails" component={PublicationDetailsScreen} />
      <BookshelfStack.Screen name="GenreDetails" component={GenreDetailsScreen} />
    </BookshelfStack.Navigator>
  );
}

// Stack navigator for Search tab (now uses ExploreScreen as main)
const ExploreStack = createNativeStackNavigator();
function ExploreStackScreen() {
  return (
    <ExploreStack.Navigator screenOptions={{ headerShown: false }}>
      <ExploreStack.Screen name="ExploreMain" component={ExploreScreen} />
      <ExploreStack.Screen name="BookDetails" component={BookDetailsScreen} />
      <ExploreStack.Screen name="AuthorDetails" component={AuthorDetailsScreen} />
      <ExploreStack.Screen name="ArtistDetails" component={ArtistDetailsScreen} />
      <ExploreStack.Screen name="PublicationDetails" component={PublicationDetailsScreen} />
      <ExploreStack.Screen name="GenreDetails" component={GenreDetailsScreen} />
    </ExploreStack.Navigator>
  );
}

// Stack navigator for Profile tab
const ProfileStack = createNativeStackNavigator();
function ProfileStackScreen() {
  return (
    <ProfileStack.Navigator screenOptions={{ headerShown: false }}>
      <ProfileStack.Screen name="ProfileMain" component={ProfileScreen} />
    </ProfileStack.Navigator>
  );
}

// Order and labels follow the Version 2 design: Home, Search, Library, Profile.
const TABS: TabItem[] = [
  { route: 'Home', label: 'Home', icon: 'home-outline', iconActive: 'home' },
  { route: 'Search', label: 'Search', icon: 'search-outline', iconActive: 'search' },
  { route: 'Bookshelf', label: 'Library', icon: 'library-outline', iconActive: 'library' },
  { route: 'Profile', label: 'Profile', icon: 'person-outline', iconActive: 'person' },
];

function MainTabNavigator() {
  const miniPlayerVisible = usePlayerStore((state) => state.currentBook !== null);
  const chromeHeight = useFloatingChromeHeight(miniPlayerVisible);

  return (
    <View style={styles.root}>
      <Tab.Navigator
        backBehavior="firstRoute"
        tabBar={(props) => <FloatingTabBar {...props} items={TABS} />}
        screenOptions={{
          headerShown: false,
          // The floating tab bar and mini player sit over the screens, so every tab screen reserves their height.
          sceneStyle: { paddingBottom: chromeHeight, backgroundColor: color.background },
        }}
      >
        <Tab.Screen name="Home" component={HomeStackScreen} />
        <Tab.Screen name="Search" component={ExploreStackScreen} />
        <Tab.Screen name="Bookshelf" component={BookshelfStackScreen} />
        <Tab.Screen name="Profile" component={ProfileStackScreen} />
      </Tab.Navigator>
      <MiniPlayer />
    </View>
  );
}

// react-navigation defaults to a light theme; its background shows behind the floating tab bar.
const navTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: color.background, card: color.header, border: color.border, primary: color.accent, text: color.text },
};

export function AppNavigator() {
  // Android Back: screens pop as usual and other tabs return to Home. On the first screen (Home, or Login
  // when signed out) there is nothing to go back to, so ask for a second press instead of closing the app.
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    let lastPress = 0;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const nav = navigationRef.current;
      if (!nav || !nav.isReady() || nav.canGoBack()) return false;
      const now = Date.now();
      if (now - lastPress < 2000) return false;
      lastPress = now;
      ToastAndroid.show('Press back again to exit', ToastAndroid.SHORT);
      return true;
    });
    return () => sub.remove();
  }, []);

  // Match the phone's own bars (gesture area / back-home-recents buttons) to the theme.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(color.background).catch(() => {});
    NavigationBar.setButtonStyleAsync('light').catch(() => {});
  }, []);

  const { colors } = useTheme();
  const routeNameRef = useRef<string | undefined>();

  // App-open ad ("welcome image") — shown once per app launch, right after
  // the splash screen hands off to Login/MainTabs. Rendered as an overlay
  // on top of the navigator; does not touch SplashScreen at all.
  const [appOpenAd, setAppOpenAd] = useState<AppOpenAd | null>(null);
  const [showAppOpenAd, setShowAppOpenAd] = useState(false);
  const hasLeftSplashRef = useRef(false);
  const hasShownAdRef = useRef(false);

  useEffect(() => {
    fetchActiveAppOpenAd().then(setAppOpenAd);
  }, []);

  // The ad fetch is a network call and may resolve after we've already left
  // Splash (Splash's own minimum display time can be shorter than the
  // round-trip). If that happens, show it as soon as it arrives instead of
  // silently missing the window — only the navigation-state-change handler
  // below covers the case where the fetch was already done in time.
  useEffect(() => {
    if (appOpenAd && hasLeftSplashRef.current && !hasShownAdRef.current) {
      hasShownAdRef.current = true;
      setShowAppOpenAd(true);
    }
  }, [appOpenAd]);

  const onNavigationReady = () => {
    routeNameRef.current = getActiveRouteName(navigationRef.current?.getRootState());
  };

  const onNavigationStateChange = (state: NavigationState | undefined) => {
    const previousRouteName = routeNameRef.current;
    const currentRouteName = getActiveRouteName(state);

    if (previousRouteName !== currentRouteName && currentRouteName) {
      // Track screen view
      Analytics.screenView(currentRouteName);

      // Track tab switches
      const tabs = ['Home', 'Bookshelf', 'Search', 'Profile'];
      if (tabs.includes(currentRouteName)) {
        Analytics.track(AnalyticsEvents.TAB_SWITCHED, { tab_name: currentRouteName });
      }

      // First time we leave Splash this app session — show the welcome
      // image overlay (if an admin has one active).
      if (!hasLeftSplashRef.current && previousRouteName === 'Splash' && currentRouteName !== 'Splash') {
        hasLeftSplashRef.current = true;
        if (appOpenAd && !hasShownAdRef.current) {
          hasShownAdRef.current = true;
          setShowAppOpenAd(true);
        }
      }
    }

    routeNameRef.current = currentRouteName;
  };

  return (
    <View style={styles.root}>
      <NavigationContainer
        theme={navTheme}
        ref={navigationRef}
        linking={linking}
        onReady={onNavigationReady}
        onStateChange={onNavigationStateChange}
      >
        <RootStack.Navigator
          initialRouteName="Splash"
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            animation: 'slide_from_right',
          }}
        >
          {/* Auth Screens */}
          <RootStack.Screen name="Splash" component={SplashScreen} />
          <RootStack.Screen name="Login" component={LoginScreen} />
          <RootStack.Screen name="Register" component={RegisterScreen} />
          <RootStack.Screen name="OTPVerification" component={OTPVerificationScreen} />

          {/* Main App with Bottom Tabs */}
          <RootStack.Screen name="MainTabs" component={MainTabNavigator} />

          {/* Player as Modal - covers tabs */}
          <RootStack.Screen
            name="Player"
            component={PlayerScreen}
            options={{
              presentation: 'modal',
              animation: 'slide_from_bottom',
              gestureEnabled: true,
              gestureDirection: 'vertical',
            }}
          />

          {/* Subscription plans (Google Play Billing), reachable from any tab */}
          <RootStack.Screen name="Subscription" component={SubscriptionScreen} />
          <RootStack.Screen name="Purchases" component={PurchasesScreen} />
          <RootStack.Screen name="Notifications" component={NotificationsScreen} />
          <RootStack.Screen name="Reviews" component={ReviewsScreen} />
          <RootStack.Screen name="Support" component={SupportScreen} />
          <RootStack.Screen name="SupportTicket" component={SupportTicketScreen} />

          {/* Development only: open with  adb shell am start -a android.intent.action.VIEW -d shrota://dev/gallery */}
          {__DEV__ ? <RootStack.Screen name="DesignGallery" component={DesignGalleryScreen} /> : null}

          {/* Deep Link Handler */}
          <RootStack.Screen name="DeepLinkHandler" component={DeepLinkHandlerScreen} />
        </RootStack.Navigator>
      </NavigationContainer>

      {showAppOpenAd && appOpenAd && (
        <AppOpenAdOverlay
          imageUrl={getAppOpenAdUrl(appOpenAd.file)}
          link={appOpenAd.link}
          onClose={() => setShowAppOpenAd(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
