/**
 * Tasarım token'ları. GEÇİCİ değerler — Figma değişkenlerinden (FC bileşenleri, node 112:6)
 * çekilip güncellenecek. Bileşenler renkleri/ölçüleri yalnızca buradan almalı.
 */
export const colors = {
  primary: '#E2557A',
  primarySoft: '#FBE3EA',
  background: '#FFFFFF',
  surface: '#F7F4F6',
  text: '#1F1A1D',
  textMuted: '#6E6469',
  border: '#E6DFE3',
  period: '#E2557A',
  fertile: '#5BB6A6',
  ovulation: '#7A6FE0',
  danger: '#D64545',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 20, pill: 999 } as const;

export const typography = {
  title: { fontSize: 28, fontWeight: '700' as const, lineHeight: 34 },
  heading: { fontSize: 20, fontWeight: '600' as const, lineHeight: 26 },
  body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 22 },
  caption: { fontSize: 13, fontWeight: '400' as const, lineHeight: 18 },
} as const;

export const theme = { colors, spacing, radius, typography };
export type Theme = typeof theme;
