import { useMemo } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { lunaXml, type LunaBg, type LunaColor, type LunaLook } from './lunaSvg';

export type { LunaLook } from './lunaSvg';

/**
 * FC/Luna (Figma 151:2082) — maskot. Faza göre hal (M2), dolaptan aksesuar/renk/arka plan (M3).
 * `bg` eski API ile uyumluluk için kabul edilir; çizim saydamdır.
 */
export function Luna({
  size = 56,
  look = 'plain',
  items,
  color,
  backdrop,
}: {
  size?: number;
  look?: LunaLook;
  bg?: string;
  items?: string[];
  color?: LunaColor;
  backdrop?: LunaBg;
}) {
  const xml = useMemo(() => lunaXml({ look, items, color, bg: backdrop }), [look, items, color, backdrop]);
  return (
    <View accessibilityRole="image" accessibilityLabel="Luna" style={{ width: size, height: size }}>
      <SvgXml xml={xml} width={size} height={size} />
    </View>
  );
}
