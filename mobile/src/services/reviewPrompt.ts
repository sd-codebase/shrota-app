import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * When to ask a listener to rate Shrota on the Play Store.
 *
 * The first finished chapter makes the app ask. "Skip for now" asks again 7 days later,
 * and so on until the listener rates. Rating (any star) ends it for good.
 * State is kept per user on this device.
 */

const KEY_PREFIX = '@shrota_review_prompt_';
export const REASK_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

export interface ReviewPromptState {
  /** A chapter has been finished, so asking is allowed. */
  eligible: boolean;
  /** When the card was last shown (ms since epoch), or null. */
  lastAskedAt: number | null;
  /** The listener tapped a star. Never ask again. */
  rated: boolean;
}

const EMPTY: ReviewPromptState = { eligible: false, lastAskedAt: null, rated: false };

type Listener = () => void;
const listeners = new Set<Listener>();

/** Called whenever something happens that may make the card due (a chapter finished). */
export function onReviewPromptChange(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function notify() {
  listeners.forEach((fn) => fn());
}

/** The signed-in user the service works for. Set by the app when the user changes. */
let activeUserId: string | null = null;
export function setReviewPromptUser(userId: string | null) {
  activeUserId = userId;
}

function key(userId: string) {
  return `${KEY_PREFIX}${userId}`;
}

export async function loadState(userId: string): Promise<ReviewPromptState> {
  try {
    const raw = await AsyncStorage.getItem(key(userId));
    if (!raw) return { ...EMPTY };
    const parsed = JSON.parse(raw) as Partial<ReviewPromptState>;
    return {
      eligible: parsed.eligible === true,
      lastAskedAt: typeof parsed.lastAskedAt === 'number' ? parsed.lastAskedAt : null,
      rated: parsed.rated === true,
    };
  } catch {
    return { ...EMPTY };
  }
}

async function save(userId: string, state: ReviewPromptState) {
  try {
    await AsyncStorage.setItem(key(userId), JSON.stringify(state));
  } catch {
    // Not being able to remember only means we may ask a bit early. Never block the listener.
  }
}

/** Pure rule: should the card be shown now? */
export function isDue(state: ReviewPromptState, now: number = Date.now()): boolean {
  if (state.rated || !state.eligible) return false;
  if (state.lastAskedAt === null) return true;
  return now - state.lastAskedAt >= REASK_AFTER_MS;
}

/** A chapter was finished. The first one makes the listener eligible. */
export async function noteChapterFinished() {
  if (!activeUserId) return;
  const state = await loadState(activeUserId);
  if (state.eligible) return;
  await save(activeUserId, { ...state, eligible: true });
  notify();
}

export async function shouldAsk(userId: string): Promise<boolean> {
  return isDue(await loadState(userId));
}

/** The card went on screen: starts the 7 day wait before it may come back. */
export async function markShown(userId: string) {
  const state = await loadState(userId);
  await save(userId, { ...state, lastAskedAt: Date.now() });
}

/** The listener tapped a star. Never ask again. */
export async function markRated(userId: string) {
  const state = await loadState(userId);
  await save(userId, { ...state, eligible: true, rated: true });
}
