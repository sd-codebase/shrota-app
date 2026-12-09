import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { size, space } from '../theme';

/**
 * Where the floating chrome sits. The tab navigator owns this space: it pads every tab screen by
 * `useFloatingChromeHeight`, so screens themselves never think about the tab bar or mini player.
 */

/** Distance from the bottom edge to the bottom of the floating tab bar. */
export function useTabBarBottom(): number {
  return useSafeAreaInsets().bottom + size.tabBarInset;
}

/** Distance from the bottom edge to the bottom of the mini player (it sits just above the tab bar). */
export function useMiniPlayerBottom(): number {
  return useTabBarBottom() + size.tabBar + space.sm;
}

/** Height the floating tab bar (and mini player, when something is playing) takes from the bottom of a screen. */
export function useFloatingChromeHeight(miniPlayerVisible: boolean): number {
  const base = useTabBarBottom() + size.tabBar + space.sm;
  return miniPlayerVisible ? base + size.miniPlayer + space.sm : base;
}
