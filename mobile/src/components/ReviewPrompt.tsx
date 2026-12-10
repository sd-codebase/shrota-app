import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import * as StoreReview from 'expo-store-review';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { markRated, markShown, onReviewPromptChange, setReviewPromptUser, shouldAsk } from '../services/reviewPrompt';
import { Analytics } from '../services/analytics';
import { BottomSheet, Rating, Text, Touchable } from '../ui';
import { space } from '../theme';

/** Wait a moment after a pause so the card does not land on the same tap. */
const SETTLE_MS = 1200;

/**
 * Asks the listener to rate Shrota on the Play Store, once a chapter has been finished.
 * It never shows while audio is playing. A star opens Google's own review sheet and ends the asking;
 * "Skip for now" brings the card back after 7 days.
 */
export function ReviewPrompt() {
  const { user } = useAuth();
  const { isPlaying } = usePlayer();
  const userId = user?.id ?? null;
  const [visible, setVisible] = useState(false);
  const [stars, setStars] = useState(0);
  const busy = useRef(false);
  const playingRef = useRef(isPlaying);
  playingRef.current = isPlaying;

  useEffect(() => {
    setReviewPromptUser(userId);
    return () => setReviewPromptUser(null);
  }, [userId]);

  // Signing out closes the card.
  useEffect(() => {
    if (!userId) setVisible(false);
  }, [userId]);

  const check = useCallback(async () => {
    if (!userId || busy.current || playingRef.current) return;
    busy.current = true;
    try {
      if (!(await shouldAsk(userId))) return;
      // The listener may have pressed play while we were reading the state.
      if (playingRef.current) return;
      await markShown(userId);
      setStars(0);
      setVisible(true);
      Analytics.track('review_prompt_shown');
    } finally {
      busy.current = false;
    }
  }, [userId]);

  // Check shortly after playback stops or pauses, when a chapter finishes, and when the app returns.
  useEffect(() => {
    if (isPlaying) return;
    const timer = setTimeout(check, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [isPlaying, check]);

  useEffect(() => {
    const off = onReviewPromptChange(() => setTimeout(check, SETTLE_MS));
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') setTimeout(check, SETTLE_MS);
    });
    return () => {
      off();
      sub.remove();
    };
  }, [check]);

  const skip = () => {
    setVisible(false);
    Analytics.track('review_prompt_skipped');
  };

  const rate = async (value: number) => {
    if (!userId || stars) return;
    setStars(value);
    Analytics.track('review_prompt_rated', { stars: value });
    await markRated(userId);
    // Let the stars fill in for a moment, then hand over to Google's sheet.
    setTimeout(async () => {
      setVisible(false);
      try {
        if ((await StoreReview.isAvailableAsync()) && (await StoreReview.hasAction())) {
          await StoreReview.requestReview();
        }
      } catch {
        // Google decides whether the sheet shows. Nothing to recover.
      }
    }, 350);
  };

  return (
    <BottomSheet visible={visible} onClose={skip}>
      <View style={styles.body}>
        <Text variant="heading" align="center">
          Enjoying Shrota?
        </Text>
        <Text color="muted" align="center" style={styles.sub}>
          Tap a star to rate your experience
        </Text>
        <View style={styles.stars}>
          <Rating value={stars} onChange={rate} starSize={36} />
        </View>
        <Touchable onPress={skip} hitSlop={12} accessibilityLabel="Skip for now" style={styles.skip}>
          <Text variant="caption" color="muted">
            Skip for now
          </Text>
        </Touchable>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: 'center', paddingTop: space.md },
  sub: { marginTop: space.xs },
  stars: { marginTop: space.lg },
  skip: { marginTop: space.lg, padding: space.sm },
});
