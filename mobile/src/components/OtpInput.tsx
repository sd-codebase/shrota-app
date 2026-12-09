import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { NativeSyntheticEvent, StyleSheet, TextInput, TextInputKeyPressEventData, View } from 'react-native';
import { color, radius, space, typeStyle } from '../theme';

export interface OtpInputHandle {
  /** Move the cursor to a box (default: the first). */
  focus: (index?: number) => void;
}

export interface OtpInputProps {
  /** One entry per box; '' when empty. */
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
}

/** Row of single-digit boxes for a one-time code. Handles typing, backspace, paste and SMS autofill. */
export const OtpInput = forwardRef<OtpInputHandle, OtpInputProps>(function OtpInput({ value, onChange, disabled }, ref) {
  const length = value.length;
  const inputs = useRef<(TextInput | null)[]>([]);

  useImperativeHandle(ref, () => ({ focus: (index = 0) => inputs.current[index]?.focus() }), []);

  const handleChange = (text: string, index: number) => {
    const digits = text.replace(/[^0-9]/g, '');

    if (digits.length > 1) {
      // Paste or autofill: always fill from the first box.
      const next = Array(length).fill('');
      for (let i = 0; i < Math.min(digits.length, length); i++) next[i] = digits[i];
      onChange(next);
      inputs.current[Math.min(digits.length, length) - 1]?.focus();
      return;
    }

    const next = [...value];
    next[index] = digits;
    onChange(next);
    if (digits && index < length - 1) inputs.current[index + 1]?.focus();
  };

  const handleKeyPress = (e: NativeSyntheticEvent<TextInputKeyPressEventData>, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !value[index] && index > 0) inputs.current[index - 1]?.focus();
  };

  return (
    <View style={styles.row}>
      {value.map((digit, index) => (
        <TextInput
          key={index}
          ref={(el) => {
            inputs.current[index] = el;
          }}
          style={[styles.box, { borderColor: digit ? color.accent : color.border }]}
          value={digit}
          editable={!disabled}
          onChangeText={(text) => handleChange(text, index)}
          onKeyPress={(e) => handleKeyPress(e, index)}
          keyboardType="number-pad"
          maxLength={length}
          selectTextOnFocus
          selectionColor={color.accent}
          autoComplete={index === 0 ? 'sms-otp' : 'off'}
          textContentType={index === 0 ? 'oneTimeCode' : 'none'}
          accessibilityLabel={`Digit ${index + 1} of ${length}`}
        />
      ))}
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
    color: color.text,
    textAlign: 'center',
    ...typeStyle('title'),
    paddingVertical: 0,
  },
});
