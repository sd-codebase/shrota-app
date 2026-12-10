import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { color, radius, space, typeStyle } from '../theme';
import { Text } from '../ui';

export interface OtpInputHandle {
  /** Open the keyboard on the code field. */
  focus: (index?: number) => void;
}

export interface OtpInputProps {
  /** One entry per box; '' when empty. */
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
}

/**
 * Row of boxes for a one-time code. One hidden input receives everything the user types, pastes or
 * gets from SMS autofill, and the boxes only display it, so fast typing never loses a digit.
 */
export const OtpInput = forwardRef<OtpInputHandle, OtpInputProps>(function OtpInput({ value, onChange, disabled }, ref) {
  const length = value.length;
  const input = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);
  const code = value.join('');

  // Android keeps an input "focused" after its keyboard is dismissed (e.g. by tapping a button), and
  // focus() on it then does nothing. Blur first so the keyboard always comes back.
  const openKeyboard = () => {
    const field = input.current;
    if (!field) return;
    if (field.isFocused()) field.blur();
    setTimeout(() => input.current?.focus(), 60);
  };

  useImperativeHandle(ref, () => ({ focus: openKeyboard }));

  const handleChange = (text: string) => {
    if (disabled) return;
    const digits = text.replace(/[^0-9]/g, '').slice(0, length);
    onChange(Array.from({ length }, (_, i) => digits[i] ?? ''));
  };

  // The box waiting for the next digit (the last one once the code is complete).
  const active = Math.min(code.length, length - 1);

  return (
    <View>
      <Pressable style={styles.row} onPress={openKeyboard}>
        {value.map((digit, index) => (
          <View
            key={index}
            style={[styles.box, { borderColor: digit || (focused && index === active) ? color.accent : color.border }]}
            accessible
            accessibilityLabel={`Digit ${index + 1} of ${length}`}
          >
            <Text variant="title">{digit}</Text>
          </View>
        ))}
      </Pressable>
      <TextInput
        ref={input}
        style={styles.hidden}
        value={code}
        onChangeText={handleChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        maxLength={length}
        caretHidden
        autoComplete="sms-otp"
        textContentType="oneTimeCode"
        accessibilityLabel={`One-time code, ${length} digits`}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: space.sm },
  box: {
    flex: 1,
    height: 56,
    borderRadius: radius.md,
    borderWidth: 1.5,
    backgroundColor: color.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Kept in the layout (not display:none) so it can take focus, but invisible and under the boxes.
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0, ...typeStyle('body') },
});
