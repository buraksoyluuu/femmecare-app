import { StyleSheet, View } from 'react-native';

import { palette } from '@/theme/tokens';

/**
 * FC/Luna (Figma 151:2082) — GEÇİCİ yer tutucu.
 * Final çizim/animasyon (Rive/Lottie) illüstratörden gelecek; o zaman yalnızca bu bileşen değişir.
 * Hilal: iki daire üst üste bindirilerek çizilir.
 */
export type LunaLook = 'plain' | 'period' | 'follicular' | 'ovulation' | 'luteal' | 'pregnancy' | 'pro';

const tint: Record<LunaLook, string> = {
  plain: '#EF7F95',
  period: palette.red500,
  follicular: '#F4A3B4',
  ovulation: palette.violet500,
  luteal: '#C77DD6',
  pregnancy: '#F29BB0',
  pro: palette.violet600,
};

export function Luna({ size = 56, look = 'plain', bg = palette.sand }: { size?: number; look?: LunaLook; bg?: string }) {
  return (
    <View accessibilityRole="image" accessibilityLabel="Luna" style={{ width: size, height: size }}>
      <View style={[styles.disc, { width: size, height: size, borderRadius: size / 2, backgroundColor: tint[look] }]} />
      <View
        style={[
          styles.disc,
          { width: size * 0.8, height: size * 0.8, borderRadius: size * 0.4, backgroundColor: bg, left: size * 0.38, top: -size * 0.12 },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({ disc: { position: 'absolute' } });
