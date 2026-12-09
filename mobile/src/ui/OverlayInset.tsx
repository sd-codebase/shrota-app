import React, { createContext, useContext } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { size, space } from '../theme';

/** What floats above the bottom of the screen. Navigation sets this; Screen reads it. */
export interface OverlayState {
  tabBar: boolean;
  miniPlayer: boolean;
}

const OverlayContext = createContext<OverlayState>({ tabBar: false, miniPlayer: false });

export function OverlayInsetProvider({ value, children }: { value: OverlayState; children: React.ReactNode }) {
  return <OverlayContext.Provider value={value}>{children}</OverlayContext.Provider>;
}

/** Distance from the bottom edge to the top of the floating tab bar. */
export function useTabBarBottom(): number {
  return useSafeAreaInsets().bottom + size.tabBarInset;
}

/** Distance from the bottom edge to the top of the mini player (it sits just above the tab bar). */
export function useMiniPlayerBottom(): number {
  return useTabBarBottom() + size.tabBar + space.sm;
}

/**
 * Bottom padding scrolling content needs so its last item is not hidden behind the
 * floating tab bar and mini player.
 */
export function useBottomOverlayInset(): number {
  const { tabBar, miniPlayer } = useContext(OverlayContext);
  const tabBarBottom = useTabBarBottom();
  const insetBottom = useSafeAreaInsets().bottom;
  let inset = insetBottom + space.lg;
  if (tabBar) inset = tabBarBottom + size.tabBar + space.lg;
  if (miniPlayer) inset += size.miniPlayer + space.sm;
  return inset;
}
