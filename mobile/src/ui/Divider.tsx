import React from 'react';
import { StyleSheet, View } from 'react-native';
import { color, size } from '../theme';

export function Divider() {
  return <View style={styles.line} />;
}

const styles = StyleSheet.create({ line: { height: size.hairline, backgroundColor: color.border } });
