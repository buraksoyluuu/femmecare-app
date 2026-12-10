import { StyleSheet, Text, View } from 'react-native';

import { Luna } from '@/components/fc/Luna';
import { useMyLuna } from '@/features/rewards/useLunaLook';
import { fonts, palette } from '@/theme/tokens';

export const AVATAR_EMOJIS = ['🌸', '🌙', '🌷', '🦋', '🌼', '🍓', '🍑', '🌿', '☀️', '⭐', '💜', '🐱', '🐰', '🦊', '🐼', '🌈', '🧘‍♀️', '📚', '☕', '🎧', '🌊', '🍀', '🎨', '💐'] as const;

/** B-52: avatar — emoji, "luna" (dolaptaki Luna) ya da baş harf. */
export function UserAvatar({ avatar, name, size = 52 }: { avatar: string | null | undefined; name: string | null | undefined; size?: number }) {
  const r = size / 2;
  if (avatar === 'luna') return <LunaAvatar size={size} />;
  return (
    <View style={[styles.base, { width: size, height: size, borderRadius: r, backgroundColor: avatar ? palette.violet50 : palette.rose500 }]}>
      <Text style={avatar ? { fontSize: size * 0.5 } : [styles.initial, { fontSize: size * 0.38 }]}>
        {avatar ?? (name?.[0] ?? 'F').toLocaleUpperCase()}
      </Text>
    </View>
  );
}

function LunaAvatar({ size }: { size: number }) {
  const my = useMyLuna();
  return (
    <View style={[styles.base, { width: size, height: size, borderRadius: size / 2, backgroundColor: palette.violet50, overflow: 'hidden' }]}>
      <Luna size={size * 0.92} items={my.items} color={my.color} />
    </View>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: fonts.extrabold, color: palette.white },
});
