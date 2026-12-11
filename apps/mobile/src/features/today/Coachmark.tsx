import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Button } from '@/components/fc/Button';
import { Luna } from '@/components/fc/Luna';
import { cardPlacement, onScreen, TOUR_KEY, TOUR_STEPS, useTour } from '@/features/tour/store';
import { fonts, palette } from '@/theme/tokens';

export { TOUR_KEY, TOUR_STEPS };

const PAD = 8;
const DIM = 'rgba(20,16,40,0.62)';

/** B-13 + B-17: ilk giriş turu — hedef öğe spot ışığıyla vurgulanır; hedef yoksa alt kart. */
export function Coachmark() {
  const { t } = useTranslation();
  const { width: W, height: H } = useWindowDimensions();
  const open = useTour((s) => s.open);
  const rects = useTour((s) => s.rects);
  const start = useTour((s) => s.start);
  const finish = useTour((s) => s.finish);
  const [i, setI] = useState(0);

  // Her odaklanmada kontrol: "İpuçlarını yeniden göster" sonrası Bugün'e dönünce tur baştan açılır.
  useFocusEffect(useCallback(() => {
    // Ölçümler yerleşsin diye kısa gecikme.
    const timer = setTimeout(() => {
      AsyncStorage.getItem(TOUR_KEY)
        .then((v) => {
          if (!v) {
            setI(0);
            start();
          }
        })
        .catch(() => undefined);
    }, 700);
    return () => clearTimeout(timer);
  }, [start]));

  const step = TOUR_STEPS[i];
  const last = i === TOUR_STEPS.length - 1;
  // Hedef ekran dışındaysa (ör. gebelikte kayıt kartı aşağıda) spot yerine ortadaki kart — kart asla ekran dışına düşmez.
  const r = onScreen(rects[step], H) ? rects[step] : undefined;
  const place = cardPlacement(r, H);
  const hole = r ? { x: Math.max(0, r.x - PAD), y: Math.max(0, r.y - PAD), w: r.w + PAD * 2, h: r.h + PAD * 2 } : null;
  const next = () => {
    if (last) {
      finish();
      setI(0);
    } else {
      useTour.getState().measurers[TOUR_STEPS[i + 1]]?.();
      setI(i + 1);
    }
  };

  return (
    <Modal visible={open} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={finish}>
      <View style={StyleSheet.absoluteFill}>
        {hole ? (
          <>
            <View style={[styles.dim, { left: 0, top: 0, width: W, height: hole.y }]} />
            <View style={[styles.dim, { left: 0, top: hole.y, width: hole.x, height: hole.h }]} />
            <View style={[styles.dim, { left: hole.x + hole.w, top: hole.y, width: Math.max(0, W - hole.x - hole.w), height: hole.h }]} />
            <View style={[styles.dim, { left: 0, top: hole.y + hole.h, width: W, height: Math.max(0, H - hole.y - hole.h) }]} />
            <View pointerEvents="none" style={[styles.ring, { left: hole.x, top: hole.y, width: hole.w, height: hole.h }]} />
          </>
        ) : (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: DIM }]} />
        )}
        <View
          style={[
            styles.cardWrap,
            place === 'below' && hole ? { top: Math.min(hole.y + hole.h + 12, H - 320) } : place === 'above' && hole ? { bottom: H - hole.y + 12 } : { bottom: 16 },
          ]}
        >
          <View style={styles.card} accessibilityViewIsModal>
            <Luna size={44} />
            <Text style={styles.title}>{t(`tour.${step}.title`)}</Text>
            <Text style={styles.body}>{t(`tour.${step}.body`)}</Text>
            <View style={styles.dots}>
              {TOUR_STEPS.map((s, k) => (
                <View key={s} style={[styles.dot, k === i && styles.dotOn]} />
              ))}
            </View>
            <Button label={t(last ? 'tour.done' : 'tour.next')} onPress={next} />
            {!last && (
              <Pressable accessibilityRole="button" onPress={finish} hitSlop={10}>
                <Text style={styles.skip}>{t('tour.skip')}</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  dim: { position: 'absolute', backgroundColor: DIM },
  ring: { position: 'absolute', borderRadius: 18, borderWidth: 3, borderColor: palette.white },
  cardWrap: { position: 'absolute', left: 16, right: 16 },
  card: { backgroundColor: palette.white, borderRadius: 24, padding: 20, gap: 10, alignItems: 'center' },
  title: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.ink800, textAlign: 'center' },
  body: { fontFamily: fonts.medium, fontSize: 14.5, lineHeight: 20, color: palette.ink700, textAlign: 'center' },
  dots: { flexDirection: 'row', gap: 6, marginVertical: 2 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: palette.ink100 },
  dotOn: { backgroundColor: palette.violet600, width: 18 },
  skip: { fontFamily: fonts.semibold, fontSize: 14.5, color: palette.ink700, marginTop: 2 },
});
