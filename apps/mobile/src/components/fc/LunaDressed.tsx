import { StyleSheet, Text, View } from 'react-native';

import { Luna, type LunaLook } from './Luna';

/** Luna + dolaptan giydirilmiş öğeler (Luna'nın dolabı). Öğeler emoji katmanı olarak Luna'nın üstüne yerleşir. */
const SLOTS: Record<string, { emoji: string; x: number; y: number; s: number; behind?: boolean }> = {
  cape: { emoji: '✨', x: -0.18, y: 0.55, s: 0.38, behind: true },
  hoodie: { emoji: '🧥', x: 0.18, y: 0.62, s: 0.42 },
  scarf: { emoji: '🧣', x: 0.05, y: 0.5, s: 0.36 },
  glasses: { emoji: '👓', x: 0.02, y: 0.28, s: 0.34 },
  crown: { emoji: '🌼', x: 0.12, y: -0.22, s: 0.38 },
  bow: { emoji: '🎀', x: 0.62, y: -0.08, s: 0.3 },
  heart: { emoji: '💗', x: -0.12, y: 0.66, s: 0.26 },
};

export function LunaDressed({ items, size = 120, look = 'pro', bg }: { items: string[]; size?: number; look?: LunaLook; bg?: string }) {
  const layer = (behind: boolean) =>
    items
      .filter((id) => SLOTS[id] && !!SLOTS[id].behind === behind)
      .map((id) => {
        const s = SLOTS[id];
        return (
          <Text key={id} style={[styles.item, { left: s.x * size, top: s.y * size, fontSize: s.s * size, lineHeight: s.s * size * 1.2 }]}>
            {s.emoji}
          </Text>
        );
      });
  return (
    <View accessibilityRole="image" accessibilityLabel={`Luna ${items.join(' ')}`} style={{ width: size * 1.2, height: size * 1.25, paddingTop: size * 0.22, alignItems: 'center' }}>
      <View style={{ width: size, height: size }}>
        {layer(true)}
        <Luna size={size} look={look} bg={bg} />
        {layer(false)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ item: { position: 'absolute' } });
