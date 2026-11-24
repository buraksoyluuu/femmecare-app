import { Pressable, StyleSheet, Text } from 'react-native';

import { fonts, palette, radius, typography } from '@/theme/tokens';

/** FC/Chip (Figma 112:30). Selected = kullanıcı seçimi · Purple = bilgi etiketi (faz, tahmin). */
type Props = {
  label: string;
  selected?: boolean;
  tone?: 'default' | 'purple';
  onPress?: () => void;
};

export function Chip({ label, selected = false, tone = 'default', onPress }: Props) {
  const variant = selected ? 'selected' : tone;
  return (
    <Pressable
      accessibilityRole={onPress ? 'checkbox' : 'text'}
      accessibilityState={onPress ? { checked: selected } : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={[styles.base, bg[variant]]}
    >
      <Text style={[styles.label, text[variant]]}>{label}</Text>
    </Pressable>
  );
}

const bg = StyleSheet.create({
  default: { backgroundColor: palette.ink100 },
  selected: { backgroundColor: palette.rose500 },
  purple: { backgroundColor: palette.violet50 },
});

const text = StyleSheet.create({
  default: { color: palette.ink700 },
  selected: { color: palette.white, fontFamily: fonts.extrabold },
  purple: { color: palette.violet600 },
});

const styles = StyleSheet.create({
  base: { height: 28, paddingHorizontal: 13, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  label: { ...typography.label },
});
