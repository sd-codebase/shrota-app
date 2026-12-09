/**
 * Shrota design tokens, "Version 2" (black top bar, orange only where something is tappable or active).
 *
 * This is the single source of truth for colour, type, spacing, radius, size and shadow.
 * Screens and components never write a hex colour, a font size or a magic number of their own:
 * they take it from here (usually through the components in `src/ui`).
 *
 * Dark theme only.
 */
import { Platform, TextStyle, ViewStyle } from 'react-native';

// ---------------------------------------------------------------- colour

export const palette = {
  // Surfaces, darkest to lightest
  black: '#000000', // splash, full-bleed media
  bar: '#0A0A0A', // app background, top bar
  surface: '#141414', // cards, rows, inputs
  surfaceRaised: '#1F1F1F', // secondary buttons, raised cards, selected rows
  floating: '#161616', // floating tab bar, sheets that sit over content
  line: '#262626', // borders and dividers
  lineStrong: '#2C2C2C', // borders on floating elements
  outline: '#6B6B6B', // outline buttons, unselected chips

  // Text
  white: '#FFFFFF',
  textSoft: '#CFCFCF', // body copy on dark surfaces
  muted: '#A1A1A1', // secondary text, inactive icons
  faint: '#777777', // chevrons, hints
  track: '#333333', // progress / slider track
  toggleOff: '#444444',
  handle: '#555555', // bottom sheet grab handle

  // Brand
  orange: '#F26722', // the logo orange: buttons, active tab, progress
  orangeText: '#F68A55', // orange used as text or icon on black (passes contrast)
  orangeDeep: '#7A2F0C', // gradient top for the player / book hero
  orangeDarkest: '#2A1206', // gradient middle for the player / book hero
  ink: '#0A0A0A', // text and icons placed on orange

  // Status
  free: '#1F7A3A', // "Free" tag
  success: '#22C55E',
  danger: '#EF4444',
  dangerText: '#FF6B6B', // destructive text on dark
  warning: '#F5B301',

  scrim: 'rgba(0,0,0,0.62)', // behind sheets and dialogs
  scrimSoft: 'rgba(0,0,0,0.7)', // small badges over a cover
  inkTrack: 'rgba(10,10,10,0.2)', // progress track drawn on top of orange
} as const;

/** Semantic names. Components use these, not the raw palette. */
export const color = {
  background: palette.bar,
  backgroundDeep: palette.black,
  surface: palette.surface,
  surfaceRaised: palette.surfaceRaised,
  floating: palette.floating,
  border: palette.line,
  borderStrong: palette.lineStrong,
  outline: palette.outline,

  text: palette.white,
  textSoft: palette.textSoft,
  textMuted: palette.muted,
  textFaint: palette.faint,
  textOnAccent: palette.ink,
  textAccent: palette.orangeText,
  textDanger: palette.dangerText,
  placeholder: palette.faint,

  accent: palette.orange,
  accentPressed: '#D9571A',
  accentText: palette.orangeText,

  header: palette.bar,
  headerText: palette.white,
  headerBorder: palette.line,

  track: palette.track,
  toggleOff: palette.toggleOff,
  scrim: palette.scrim,

  free: palette.free,
  danger: palette.danger,
  success: palette.success,
  warning: palette.warning,
} as const;

// ---------------------------------------------------------------- spacing, radius, size

/** 4-point grid. Use `space.md` etc., never a bare number. */
export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

/** Horizontal page padding used by every screen. */
export const pagePadding = 14;

export const radius = {
  xs: 6, // tags
  sm: 10, // covers
  md: 14, // rows, inputs, groups
  lg: 16, // mini player
  xl: 20, // dialogs
  sheet: 24, // top corners of bottom sheets
  pill: 999, // buttons, chips, floating nav (any height)
} as const;

export const size = {
  touch: 44, // minimum tappable height and width
  button: 48,
  buttonSmall: 38,
  chip: 36,
  chipLarge: 38,
  input: 52,
  header: 56,
  headerLogo: 54,
  tabBar: 64,
  tabBarInset: 16, // gap between the floating tab bar and the bottom edge
  miniPlayer: 58,
  avatar: 36,
  avatarLarge: 88,
  /** Photo at the top of a writer / narrator / publisher page. */
  avatarHero: 120,
  rowCover: 72,
  /** Large cover at the top of a book page. */
  coverHero: 220,
  railCover: 128,
  toggleWidth: 46,
  toggleHeight: 26,
  icon: 22,
  iconSmall: 18,
  iconLarge: 38,
  progress: 4,
  hairline: 1,
} as const;

// ---------------------------------------------------------------- typography

/** Mukta covers Latin and Devanagari (Marathi), so one family serves every screen. */
export const fontFamily = {
  regular: 'Mukta_400Regular',
  semibold: 'Mukta_600SemiBold',
  bold: 'Mukta_700Bold',
  extrabold: 'Mukta_800ExtraBold',
} as const;

export type FontWeightName = keyof typeof fontFamily;

type TypeSpec = { fontSize: number; lineHeight: number; weight: FontWeightName; letterSpacing?: number; uppercase?: boolean };

/**
 * Marathi glyphs sit taller than Latin ones, so line heights are generous (about 1.4 to 1.5x).
 * Pick the variant by meaning (title, body, caption), not by size.
 */
export const type = {
  display: { fontSize: 28, lineHeight: 36, weight: 'extrabold' },
  title: { fontSize: 22, lineHeight: 30, weight: 'extrabold' },
  heading: { fontSize: 18, lineHeight: 26, weight: 'extrabold' },
  subtitle: { fontSize: 16, lineHeight: 24, weight: 'bold' },
  bodyStrong: { fontSize: 14, lineHeight: 21, weight: 'semibold' },
  body: { fontSize: 14, lineHeight: 21, weight: 'regular' },
  bodyLarge: { fontSize: 16, lineHeight: 24, weight: 'regular' },
  caption: { fontSize: 12, lineHeight: 17, weight: 'regular' },
  captionStrong: { fontSize: 12, lineHeight: 17, weight: 'bold' },
  label: { fontSize: 12, lineHeight: 16, weight: 'bold', letterSpacing: 1, uppercase: true },
  button: { fontSize: 16, lineHeight: 22, weight: 'extrabold' },
  buttonSmall: { fontSize: 14, lineHeight: 20, weight: 'extrabold' },
  chip: { fontSize: 14, lineHeight: 20, weight: 'bold' },
  tag: { fontSize: 11, lineHeight: 15, weight: 'bold' },
  tab: { fontSize: 13, lineHeight: 18, weight: 'bold' },
  cardTitle: { fontSize: 15, lineHeight: 20, weight: 'bold' },
} as const satisfies Record<string, TypeSpec>;

export type TypeVariant = keyof typeof type;

/** React Native style for a type variant. Android needs the family per weight and no fontWeight. */
export function typeStyle(variant: TypeVariant): TextStyle {
  const spec: TypeSpec = type[variant];
  return {
    fontFamily: fontFamily[spec.weight],
    fontSize: spec.fontSize,
    lineHeight: spec.lineHeight,
    ...(spec.letterSpacing ? { letterSpacing: spec.letterSpacing } : null),
    // fontWeight is deliberately omitted: the family already is the weight.
  };
}

export function isUppercaseVariant(variant: TypeVariant): boolean {
  return Boolean((type[variant] as TypeSpec).uppercase);
}

// ---------------------------------------------------------------- elevation

export const shadow = {
  /** Floating tab bar. */
  floating: Platform.select<ViewStyle>({
    ios: { shadowColor: '#000', shadowOpacity: 0.7, shadowRadius: 14, shadowOffset: { width: 0, height: 10 } },
    default: { elevation: 12 },
  }) as ViewStyle,
  /** Mini player, cards that lift off the page. */
  raised: Platform.select<ViewStyle>({
    ios: { shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 10, shadowOffset: { width: 0, height: 8 } },
    default: { elevation: 8 },
  }) as ViewStyle,
} as const;

// ---------------------------------------------------------------- motion

export const motion = {
  fast: 120,
  base: 200,
  sheet: 260,
} as const;

/** Opacity of a pressed control that has no colour change of its own. */
export const pressedOpacity = 0.7;

/** Opacity of a disabled control. */
export const disabledOpacity = 0.4;
