import { color } from '../theme';

/** Named text/icon colours. Components take one of these keys instead of a hex value. */
export type ColorKey = 'text' | 'soft' | 'muted' | 'faint' | 'accent' | 'onAccent' | 'danger' | 'success';

const map: Record<ColorKey, string> = {
  text: color.text,
  soft: color.textSoft,
  muted: color.textMuted,
  faint: color.textFaint,
  accent: color.textAccent,
  onAccent: color.textOnAccent,
  danger: color.textDanger,
  success: color.success,
};

export function resolveColor(key: ColorKey): string {
  return map[key];
}
