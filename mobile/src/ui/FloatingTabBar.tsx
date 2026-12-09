import React, { useEffect, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { color, radius, shadow, size, space } from '../theme';
import { Icon, IconName } from './Icon';
import { useTabBarBottom } from './OverlayInset';
import { Text } from './Text';
import { Touchable } from './Touchable';

export interface TabItem {
  /** Route name in the tab navigator. */
  route: string;
  label: string;
  icon: IconName;
  iconActive: IconName;
}

/** Hide the bar while the keyboard is open so it does not float over the input. */
function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

/**
 * Floating pill navigation. Use as `<Tab.Navigator tabBar={(p) => <FloatingTabBar {...p} items={TABS} />}>`.
 * The active tab grows into an orange pill showing its label.
 */
export function FloatingTabBar({ state, navigation, items }: BottomTabBarProps & { items: TabItem[] }) {
  const bottom = useTabBarBottom();
  const keyboard = useKeyboardVisible();
  if (keyboard) return null;
  return (
    <View style={[styles.bar, shadow.floating, { bottom }]} accessibilityRole="tablist">
      {state.routes.map((route, index) => {
        const item = items.find((i) => i.route === route.name);
        if (!item) return null;
        const focused = state.index === index;
        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name as never);
        };
        return (
          <Touchable
            key={route.key}
            onPress={onPress}
            fade={false}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={item.label}
            style={[styles.tab, focused ? styles.tabOn : null]}
          >
            <Icon name={focused ? item.iconActive : item.icon} size={24} color={focused ? 'onAccent' : 'muted'} />
            {focused ? (
              <Text variant="tab" color="onAccent">
                {item.label}
              </Text>
            ) : null}
          </Touchable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 14,
    right: 14,
    height: size.tabBar,
    borderRadius: radius.pill,
    backgroundColor: color.floating,
    borderWidth: 1,
    borderColor: color.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: space.sm,
  },
  tab: { minWidth: 48, height: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  tabOn: { backgroundColor: color.accent, paddingHorizontal: 18 },
});
