import React from 'react';
import { RefreshControlProps, ScrollView, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { color } from '../theme';
import { AppHeader, AppHeaderProps } from './AppHeader';
import { useBottomOverlayInset } from './OverlayInset';

export interface ScreenProps {
  /** Props for the black top bar. Omit for a full-bleed screen (player, splash). */
  header?: AppHeaderProps;
  /** Scroll the content (default). Set false when the child is already a list. */
  scroll?: boolean;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  contentStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Every screen starts here: dark background, status bar, optional header, and bottom padding
 * so nothing hides behind the floating tab bar or mini player.
 */
export function Screen({ header, scroll = true, refreshControl, contentStyle, children }: ScreenProps) {
  const bottom = useBottomOverlayInset();
  return (
    <View style={styles.root}>
      <StatusBar style="light" backgroundColor={header ? color.header : color.background} />
      {header ? <AppHeader {...header} /> : null}
      {scroll ? (
        <ScrollView
          refreshControl={refreshControl}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[{ paddingBottom: bottom }, contentStyle]}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.fill, contentStyle]}>{children}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.background },
  fill: { flex: 1 },
});
