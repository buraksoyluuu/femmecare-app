import { Image, Text } from 'react-native';

import { FRUIT_ART } from './fruitArt';

/** Haftanın meyve/sebze görseli: illüstrasyon varsa onu, yoksa emojiyi gösterir. */
export function FruitArt({ fruit, emoji, size, label, dim }: { fruit?: string; emoji: string; size: number; label?: string; dim?: boolean }) {
  const src = fruit ? FRUIT_ART[fruit] : undefined;
  if (src) {
    return <Image source={src} accessibilityLabel={label} style={{ width: size, height: size, opacity: dim ? 0.35 : 1 }} resizeMode="contain" />;
  }
  return (
    <Text accessibilityLabel={label} style={{ fontSize: size * 0.72, lineHeight: size, opacity: dim ? 0.35 : 1 }}>
      {emoji}
    </Text>
  );
}
