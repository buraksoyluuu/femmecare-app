import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, palette } from '@/theme/tokens';

/**
 * FC/Symptom (Figma 154:2526): Default · Seçili · Şiddetli (rozet 2–3) · Uyarı.
 * Dokun: seç/kaldır · Uzun bas: şiddet 1→2→3 (K2).
 */
export function SymptomTile({
  emoji,
  label,
  severity,
  warning,
  onPress,
  onLongPress,
  a11yHint,
}: {
  emoji: string;
  label: string;
  severity: number; // 0 = seçili değil
  warning?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  a11yHint?: string;
}) {
  const selected = severity > 0;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }} aria-checked={selected}
      accessibilityLabel={severity > 1 ? `${label}, ${severity}/3` : label}
      accessibilityHint={onLongPress ? a11yHint : undefined}
      accessibilityActions={onLongPress ? [{ name: 'longpress' }, { name: 'increment' }] : undefined}
      onAccessibilityAction={() => onLongPress?.()}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      style={styles.tile}
      testID={`tile-${label}`}
    >
      <View style={[styles.circle, selected && styles.circleOn, selected && warning && styles.circleWarn]}>
        <Text style={styles.emoji}>{emoji}</Text>
        {selected && (
          <View style={[styles.badge, warning && styles.badgeWarn]}>
            <Text style={styles.badgeText}>{severity > 1 ? severity : '✓'}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.label, selected && styles.labelOn]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { width: 76, alignItems: 'center', gap: 6 },
  circle: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#F3F4F8', alignItems: 'center', justifyContent: 'center' },
  circleOn: { backgroundColor: palette.rose100, borderWidth: 2, borderColor: palette.rose500 },
  circleWarn: { borderColor: palette.red600 },
  emoji: { fontSize: 22 },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: palette.rose500,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: palette.white,
  },
  badgeWarn: { backgroundColor: palette.red600 },
  badgeText: { fontFamily: fonts.extrabold, fontSize: 12.5, color: palette.white },
  label: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.ink600, textAlign: 'center' },
  labelOn: { color: palette.rose700, fontFamily: fonts.extrabold },
});
