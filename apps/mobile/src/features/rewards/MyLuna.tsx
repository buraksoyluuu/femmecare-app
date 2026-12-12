import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Luna } from '@/components/fc/Luna';
import { type LunaLook } from '@/components/fc/lunaSvg';

import { useMyLuna } from './useLunaLook';

/**
 * Ana kartlarda kullanıcının giydirdiği Luna (her modda). Kozmetik: akışı bozmaz, kartın köşesinde durur.
 * Dokun → Luna sohbeti, uzun bas → dolap. "Luna'yı ana ekranda göster" kapalıysa gizlenir.
 */
export function MyLuna({ size = 64, look = 'plain', testID = 'hero-luna' }: { size?: number; look?: LunaLook; testID?: string }) {
  const { t } = useTranslation();
  const me = useMyLuna();
  if (!me.home) return null;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel="Luna"
      accessibilityHint={t('today.lunaAsk')}
      onPress={() => router.push('/luna')}
      onLongPress={() => router.push('/avatar')}
      hitSlop={6}
    >
      <View style={{ width: size, height: size }}>
        <Luna size={size} look={look} items={me.items} color={me.color} backdrop={me.bg === 'none' ? undefined : me.bg} />
      </View>
    </Pressable>
  );
}
