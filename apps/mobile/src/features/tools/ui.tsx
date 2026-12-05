import { StyleSheet, Text, View, Pressable } from 'react-native';

import { fonts, palette } from '@/theme/tokens';

/** G2/G3 radyo satırı (mor halka). */
export function RadioRow({ title, sub, on, onPress, last }: { title: string; sub?: string; on: boolean; onPress: () => void; last?: boolean }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected: on }} aria-selected={on} onPress={onPress} style={[styles.row, !last && sub ? styles.divider : null]}>
      <View style={[styles.ring, on && styles.ringOn]}>{on && <View style={styles.dot} />}</View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.title, !sub && !on && styles.titleSoft]}>{title}</Text>
        {sub ? <Text style={styles.sub}>{sub}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 11 },
  divider: { borderBottomWidth: 1, borderBottomColor: '#EEF0F4' },
  ring: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: '#B4B9C7', alignItems: 'center', justifyContent: 'center' },
  ringOn: { borderColor: '#7C3AED' },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#7C3AED' },
  title: { fontFamily: fonts.extrabold, fontSize: 11.5, color: palette.ink800 },
  titleSoft: { fontFamily: fonts.semibold, color: palette.ink700 },
  sub: { fontFamily: fonts.medium, fontSize: 11, color: '#62687C', marginTop: 2 },
});
