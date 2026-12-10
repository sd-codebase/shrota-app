import React, { forwardRef, useState } from 'react';
import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { color, radius, size, space, typeStyle } from '../theme';
import { Icon, IconName } from './Icon';
import { IconButton } from './IconButton';
import { Text } from './Text';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  required?: boolean;
  error?: string | null;
  helper?: string;
  leftIcon?: IconName;
  /** Element shown at the right inside the field (a button, a unit...). */
  right?: React.ReactNode;
  /** A multiline field that starts one line tall and grows (chat reply boxes). */
  compact?: boolean;
}

/** The one text input: label above, border turns orange on focus and red on error. */
export const TextField = forwardRef<TextInput, TextFieldProps>(function TextField(
  { label, required, error, helper, leftIcon, right, multiline, compact, onFocus, onBlur, ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const border = error ? color.danger : focused ? color.accent : color.border;
  return (
    <View style={styles.wrap}>
      {label ? (
        <Text variant="bodyStrong" style={styles.label}>
          {label}
          {required ? <Text variant="bodyStrong" color="accent">{' *'}</Text> : null}
        </Text>
      ) : null}
      <View style={[styles.field, multiline ? (compact ? styles.compact : styles.multiline) : { height: size.input }, { borderColor: border }]}>
        {leftIcon ? <Icon name={leftIcon} size="md" color="muted" /> : null}
        <TextInput
          ref={ref}
          {...rest}
          multiline={multiline}
          accessibilityLabel={rest.accessibilityLabel ?? label}
          placeholderTextColor={color.placeholder}
          selectionColor={color.accent}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, multiline ? (compact ? styles.inputCompact : styles.inputMultiline) : null]}
        />
        {right}
      </View>
      {error ? (
        <Text variant="caption" color="danger" style={styles.note}>
          {error}
        </Text>
      ) : helper ? (
        <Text variant="caption" color="muted" style={styles.note}>
          {helper}
        </Text>
      ) : null}
    </View>
  );
});

export interface SearchFieldProps extends Omit<TextFieldProps, 'leftIcon' | 'right' | 'label' | 'error' | 'helper' | 'required'> {
  value: string;
  onChangeText: (text: string) => void;
  clearLabel?: string;
}

/** TextField set up for searching: magnifier, clear button, search key on the keyboard. */
export const SearchField = forwardRef<TextInput, SearchFieldProps>(function SearchField({ value, onChangeText, clearLabel = 'Clear search', ...rest }, ref) {
  return (
    <TextField
      ref={ref}
      returnKeyType="search"
      autoCorrect={false}
      {...rest}
      value={value}
      onChangeText={onChangeText}
      leftIcon="search"
      right={value ? <IconButton icon="close-circle" iconColor="muted" onPress={() => onChangeText('')} label={clearLabel} style={styles.clear} /> : undefined}
    />
  );
});

const styles = StyleSheet.create({
  wrap: { alignSelf: 'stretch' },
  label: { marginBottom: space.xs + 2 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg - 2,
    borderRadius: radius.md,
    borderWidth: 1.5,
    backgroundColor: color.surface,
  },
  multiline: { minHeight: 120, alignItems: 'flex-start', paddingVertical: space.md },
  // Single-line: fill the field height and centre the text on it, so the icon and the text share one centre line.
  input: { flex: 1, height: '100%', color: color.text, ...typeStyle('bodyLarge'), paddingVertical: 0, textAlignVertical: 'center', includeFontPadding: false },
  inputMultiline: { height: undefined, textAlignVertical: 'top', minHeight: 96 },
  compact: { minHeight: size.input, maxHeight: 140, alignItems: 'center', paddingVertical: space.sm },
  inputCompact: { height: undefined, textAlignVertical: 'center', maxHeight: 120 },
  note: { marginTop: space.xs },
  clear: { width: 32, height: 32, marginRight: -space.sm },
});
