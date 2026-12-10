import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Luna } from '@/components/fc/Luna';
import type { LunaLook } from '@/components/fc/lunaSvg';
import { TourTarget } from '@/features/tour/TourTarget';
import { useMyLuna } from '@/features/rewards/useLunaLook';
import { fonts, palette } from '@/theme/tokens';

/**
 * Luna köşesi — tüm modlarda aynı yer (M1): ana kartın hemen üstünde, giydirilmiş Luna + konuşma balonu.
 * Luna'ya dokununca dolap, balona dokununca Luna sohbeti açılır. "Ana ekranda göster" kapalıysa hiç görünmez.
 * ⚕️ Balon metinleri genel iyi oluş cümleleridir; tıbbi tavsiye değildir (backlog klinik ön inceleme).
 */
export function LunaBubble({ look, message }: { look: LunaLook; message: string }) {
  const { t } = useTranslation();
  const my = useMyLuna();
  if (!my.home) return null;
  return (
    <View style={styles.row}>
      <TourTarget id="wardrobe">
        <Pressable accessibilityRole="button" accessibilityLabel={t('avatar.title')} onPress={() => router.push('/avatar')} hitSlop={6}>
          <Luna size={76} look={look} items={my.items} color={my.color} />
        </Pressable>
      </TourTarget>
      <Pressable accessibilityRole="button" accessibilityHint={t('today.lunaAsk')} onPress={() => router.push('/luna')} style={styles.bubble}>
        <View style={styles.tail} />
        <Text style={styles.name}>Luna</Text>
        <Text style={styles.text}>{message}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 15, marginBottom: -4 },
  bubble: { flex: 1, backgroundColor: palette.white, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: palette.line },
  tail: { position: 'absolute', left: -7, top: 22, width: 14, height: 14, backgroundColor: palette.white, borderLeftWidth: 1, borderBottomWidth: 1, borderColor: palette.line, transform: [{ rotate: '45deg' }] },
  name: { fontFamily: fonts.extrabold, fontSize: 12.5, color: palette.violet600, marginBottom: 2 },
  text: { fontFamily: fonts.semibold, fontSize: 14.5, lineHeight: 20, color: palette.ink800 },
});
