import React from 'react';
import { Text as RNText, TextProps as RNTextProps, TextStyle } from 'react-native';
import { isUppercaseVariant, typeStyle, TypeVariant } from '../theme';
import { ColorKey, resolveColor } from './colorKeys';

export interface TextProps extends RNTextProps {
  /** Pick by meaning (title, body, caption...), not by size. */
  variant?: TypeVariant;
  color?: ColorKey;
  align?: TextStyle['textAlign'];
}

/**
 * The only text component screens should use. It applies the Mukta family for the weight
 * (so Marathi and English match) and caps system font scaling so large-text settings
 * enlarge text without breaking layouts.
 */
export function Text({
  variant = 'body',
  color = 'text',
  align,
  style,
  maxFontSizeMultiplier = 1.3,
  ...rest
}: TextProps) {
  return (
    <RNText
      {...rest}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[
        typeStyle(variant),
        { color: resolveColor(color) },
        isUppercaseVariant(variant) ? { textTransform: 'uppercase' } : null,
        align ? { textAlign: align } : null,
        style,
      ]}
    />
  );
}
