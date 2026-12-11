import { useEffect, useRef } from 'react';
import { Linking } from 'react-native';
import { navigate, navigationRef } from '../navigation';
import { usePlayer } from '../context/PlayerContext';

/** The link the player notification opens the app with (set by react-native-track-player). */
const NOTIFICATION_URL = 'trackplayer://notification.click';
/** Screens shown before the app is ready for the player (start-up and sign-in). */
const NOT_READY_ROUTES = ['Splash', 'Login', 'Register', 'OTPVerification'];

/**
 * Tapping the playback notification opens the app on the Player with the chapter that is playing.
 * Works when the app was running in the background and when it was closed while audio kept playing.
 */
export function NotificationOpenHandler() {
  const { restoreFromService } = usePlayer();
  const restoreRef = useRef(restoreFromService);
  restoreRef.current = restoreFromService;

  useEffect(() => {
    let cancelled = false;

    const openPlayer = async () => {
      const book = await restoreRef.current();
      if (!book) return;
      // Wait (up to ~15 s) for start-up to finish and the first real screen to show.
      for (let i = 0; i < 60 && !cancelled; i++) {
        const nav = navigationRef.current;
        const route = nav?.isReady() ? nav.getCurrentRoute()?.name : undefined;
        if (route && !NOT_READY_ROUTES.includes(route)) {
          if (route !== 'Player') navigate('Player', { book });
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
    };

    Linking.getInitialURL().then((url) => {
      if (url === NOTIFICATION_URL) openPlayer();
    });
    const sub = Linking.addEventListener('url', ({ url }) => {
      if (url === NOTIFICATION_URL) openPlayer();
    });
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, []);

  return null;
}
