/**
 * Tasarım token'ları — Figma "Bileşenler · Yeni özellikler (FC/*)" (node 112:6) değerlerinden.
 * Figma dosyasında değişken (variable) tanımlı değil; değerler bileşenlerden okundu.
 * Bileşenler renk/ölçü/fontu yalnızca buradan almalı.
 */
export const palette = {
  rose500: '#C8455F', // primary (AA: beyaz yazı 4.7:1; eski #E0566F 3.6:1), outline, chip selected, today border
  rose700: '#C0304F', // soft text, predicted text, period-light text
  rose100: '#FDE9EC', // soft bg
  red500: '#EE3B5B', // period day
  red100: '#FCDDE3', // period-light day
  red600: '#D92D45', // danger
  violet600: '#7C3AED', // fertile text, purple chip text
  violet500: '#9B4FE3', // ovulation day
  violet100: '#EBDDFB', // fertile day
  violet50: '#EEE4FA', // purple chip bg
  ink900: '#141A2B', // dark button
  ink800: '#1B1F32', // primary text, tapped day
  ink700: '#3A3F55', // chip text
  ink600: '#4B5168', // secondary text, ghost
  ink400: '#A3A9BA', // disabled text
  ink300: '#C9CCD6', // muted day
  ink200: '#DADDE6', // light border
  ink150: '#E9ECF2', // disabled bg
  ink100: '#EEF0F5', // chip bg
  ink50: '#F7F8FA', // canvas
  ink500: '#62687C', // hint text — WCAG AA (≥4.5:1 beyaz ve sand üzerinde)
  line: '#E7E5EF', // progress track, card border
  sand: '#F5F3F3', // onboarding background
  white: '#FFFFFF',
} as const;

/** B-33: tek marka dili — ana kartlar bu degradeyi, birincil eylemler rose500'ü kullanır (beyaz yazı AA). */
export const brandGradient = ['#C8455F', '#7C3AED'] as const;

export const colors = {
  primary: palette.rose500,
  primaryStrong: palette.rose700,
  primarySoft: palette.rose100,
  background: palette.white,
  canvas: palette.ink50,
  surface: palette.ink100,
  text: palette.ink800,
  textStrong: palette.ink900,
  textSecondary: palette.ink600,
  textMuted: palette.ink400,
  border: palette.ink200,
  danger: palette.red600,
  period: palette.red500,
  periodLight: palette.red100,
  fertile: palette.violet100,
  fertileText: palette.violet600,
  ovulation: palette.violet500,
} as const;

export const fonts = {
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 10, md: 14, lg: 20, pill: 999 } as const;

export const typography = {
  title: { fontFamily: fonts.extrabold, fontSize: 26, lineHeight: 32 },
  heading: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24 },
  body: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21 },
  button: { fontFamily: fonts.extrabold, fontSize: 14 },
  label: { fontFamily: fonts.bold, fontSize: 12.5 },
  caption: { fontFamily: fonts.medium, fontSize: 13.5, lineHeight: 18 },
  day: { fontSize: 11.5 },
} as const;

export const theme = { palette, colors, fonts, spacing, radius, typography };
export type Theme = typeof theme;
