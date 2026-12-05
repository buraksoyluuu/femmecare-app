import { Pressable, StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native';

import { fonts, palette, typography } from '@/theme/tokens';

/**
 * FC/Calendar Day (Figma 112:72).
 * normal · muted (diğer ay) · period · periodLight · periodToday · predicted (kesikli = tahmini regl) ·
 * fertile · ovulation · today · tapped (detay sheet açık) ·
 * editOn / editOff / editDisabled ("Regli düzenle" modu; disabled = gelecek gün).
 * hasLog = o gün kayıt (ruh hali/belirti/not) var noktası.
 */
export type DayType =
  | 'normal'
  | 'muted'
  | 'period'
  | 'periodLight'
  | 'periodToday'
  | 'predicted'
  | 'predictedRange'
  | 'fertile'
  | 'ovulation'
  | 'today'
  | 'tapped'
  | 'editOn'
  | 'editOff'
  | 'editDisabled';

type Props = {
  day: number;
  type?: DayType;
  hasLog?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
};

const cell: Record<DayType, ViewStyle> = {
  normal: {},
  muted: {},
  period: { backgroundColor: palette.red500 },
  periodLight: { backgroundColor: palette.red100 },
  periodToday: { backgroundColor: palette.red500, borderWidth: 2, borderColor: palette.ink800 },
  predicted: { borderWidth: 1.5, borderColor: palette.rose500, borderStyle: 'dashed' },
  predictedRange: { backgroundColor: '#FBEFF2' },
  fertile: { backgroundColor: palette.violet100 },
  ovulation: { backgroundColor: palette.violet500 },
  today: { backgroundColor: palette.white, borderWidth: 2, borderColor: palette.rose500 },
  tapped: { backgroundColor: palette.ink800 },
  editOn: {},
  editOff: {},
  editDisabled: {},
};

const label: Record<DayType, TextStyle> = {
  normal: { color: palette.ink600, fontFamily: fonts.medium },
  muted: { color: palette.ink300, fontFamily: fonts.medium },
  period: { color: palette.white, fontFamily: fonts.extrabold },
  periodLight: { color: palette.rose700, fontFamily: fonts.bold },
  periodToday: { color: palette.white, fontFamily: fonts.extrabold },
  predicted: { color: palette.rose700, fontFamily: fonts.bold },
  predictedRange: { color: palette.rose700, fontFamily: fonts.medium },
  fertile: { color: palette.violet600, fontFamily: fonts.bold },
  ovulation: { color: palette.white, fontFamily: fonts.extrabold },
  today: { color: palette.ink800, fontFamily: fonts.extrabold },
  tapped: { color: palette.white, fontFamily: fonts.extrabold },
  editOn: { color: palette.white, fontFamily: fonts.extrabold },
  editOff: { color: palette.ink800, fontFamily: fonts.bold },
  editDisabled: { color: palette.ink300, fontFamily: fonts.medium },
};

const darkBg: DayType[] = ['period', 'periodToday', 'ovulation', 'tapped'];

export function CalendarDay({ day, type = 'normal', hasLog = false, onPress, accessibilityLabel }: Props) {
  const isEdit = type === 'editOn' || type === 'editOff';
  const dotColor = darkBg.includes(type) ? palette.white : type === 'fertile' ? palette.violet600 : palette.rose500;
  return (
    <Pressable
      testID={`day-${day}`}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: type === 'editDisabled' || !onPress, selected: type === 'tapped' || type === 'editOn' }} aria-disabled={type === 'editDisabled' || !onPress} aria-selected={type === 'tapped' || type === 'editOn'}
      disabled={type === 'editDisabled' || !onPress}
      onPress={onPress}
      style={[styles.cell, cell[type]]}
    >
      {isEdit && <View style={[styles.selection, type === 'editOn' ? styles.selectionOn : styles.selectionOff]} />}
      <Text style={[styles.label, label[type]]}>{day}</Text>
      {hasLog && <View testID={`day-${day}-dot`} style={[styles.dot, { backgroundColor: dotColor }]} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cell: { width: 44, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  label: { ...typography.day, textAlign: 'center' },
  dot: { position: 'absolute', bottom: 6, width: 4, height: 4, borderRadius: 2 },
  selection: { position: 'absolute', width: 34, height: 34, borderRadius: 17 },
  selectionOn: { backgroundColor: palette.red500 },
  selectionOff: { borderWidth: 1.5, borderColor: palette.ink200 },
});
