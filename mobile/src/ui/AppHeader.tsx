import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color, pagePadding, palette, radius, size, space } from '../theme';
import { IconButton } from './IconButton';
import { Text } from './Text';

export interface AppHeaderProps {
  /** Page title. Omit on the home screen, which shows the logo instead. */
  title?: string;
  subtitle?: string;
  /** Show the Shrota logo tile on the left (tab home screens). */
  logo?: boolean;
  /** Show a back arrow on the left. */
  onBack?: () => void;
  backLabel?: string;
  /** Right-hand actions: IconButtons, an Avatar... */
  right?: React.ReactNode;
}

/** Black top bar used by every screen: logo or back arrow, title, actions. */
export function AppHeader({ title, subtitle, logo, onBack, backLabel = 'Go back', right }: AppHeaderProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingTop: insets.top }]}>
      <View style={styles.inner}>
        {logo ? (
          <View style={styles.tile} accessible accessibilityLabel="Shrota">
            <Image source={require('../../assets/logo-mark.png')} style={styles.logo} contentFit="contain" />
          </View>
        ) : null}
        {onBack ? <IconButton icon="arrow-back" onPress={onBack} label={backLabel} style={styles.back} /> : null}
        <View style={styles.titles}>
          {title ? (
            <Text variant="heading" numberOfLines={1} accessibilityRole="header">
              {title}
            </Text>
          ) : null}
          {subtitle ? (
            <Text variant="caption" color="muted" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: color.header, borderBottomWidth: 1, borderBottomColor: color.headerBorder },
  inner: { height: size.header, flexDirection: 'row', alignItems: 'center', paddingHorizontal: pagePadding, gap: space.sm },
  tile: { width: 44, height: 44, borderRadius: radius.md - 2, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 40, height: 40 },
  back: { marginLeft: -space.sm },
  titles: { flex: 1 },
  right: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
