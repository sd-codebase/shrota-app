import React, { createRef, useRef, useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { NavigationContainer, NavigationContainerRef, LinkingOptions, NavigationState } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
import { DeepLinkHandlerScreen } from '../screens/DeepLinkHandlerScreen';
import { SubscriptionScreen } from '../screens/SubscriptionScreen';
import { DesignGalleryScreen } from '../screens/DesignGalleryScreen';
import { RootStackParamList, MainTabParamList, AppOpenAd } from '../types';
import { useTheme } from '../context/ThemeContext';
import { Analytics, AnalyticsEvents } from '../services/analytics';
import { fetchActiveAppOpenAd } from '../services/api';
import { getAppOpenAdUrl } from '../config';
import { AppOpenAdOverlay } from '../components/AppOpenAdOverlay';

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

function MainTabNavigator() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 60 + insets.bottom,
          paddingBottom: 8 + insets.bottom,
          paddingTop: 8,
        },
        tabBarActiveTintColor: colors.brand.orange,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarShowLabel: false,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeStackScreen}
        options={{
          tabBarIcon: ({ color, size, focused }) => (
            <View style={styles.tabIconContainer}>
              <Ionicons name={focused ? 'home' : 'home-outline'} size={24} color={color} />
            </View>
          ),
        }}
      />
      <Tab.Screen
        name="Bookshelf"
        component={BookshelfStackScreen}
        options={{
          tabBarIcon: ({ color, size, focused }) => (
            <View style={styles.tabIconContainer}>
              <Ionicons name={focused ? 'library' : 'library-outline'} size={24} color={color} />
            </View>
          ),
        }}
      />
      <Tab.Screen
        name="Search"
        component={ExploreStackScreen}
        options={{
          tabBarIcon: ({ color, size, focused }) => (
            <View style={styles.tabIconContainer}>
              <Ionicons name={focused ? 'search' : 'search-outline'} size={24} color={color} />
            </View>
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileStackScreen}
        options={{
          tabBarIcon: ({ color, size, focused }) => (
            <View style={styles.tabIconContainer}>
              <Ionicons name={focused ? 'person' : 'person-outline'} size={24} color={color} />
            </View>
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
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
  tabIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
