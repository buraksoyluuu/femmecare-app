import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/fc/Button';
import { Luna } from '@/components/fc/Luna';
import { fonts, palette } from '@/theme/tokens';

export const TOUR_KEY = 'fc.tour.v1';
export const TOUR_STEPS = ['log', 'stories', 'luna', 'wardrobe'] as const;

/** B-13 ilk giriş turu: 4 adım, bir kez gösterilir, atlanabilir. */
export function Coachmark() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem(TOUR_KEY)
      .then((v) => !v && setOpen(true))
      .catch(() => undefined);
  }, []);

  const close = () => {
    setOpen(false);
    AsyncStorage.setItem(TOUR_KEY, '1').catch(() => undefined);
  };
  const step = TOUR_STEPS[i];
  const last = i === TOUR_STEPS.length - 1;

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal>
          <Luna size={48} />
          <Text style={styles.title}>{t(`tour.${step}.title`)}</Text>
          <Text style={styles.body}>{t(`tour.${step}.body`)}</Text>
          <View style={styles.dots}>
            {TOUR_STEPS.map((s, k) => (
              <View key={s} style={[styles.dot, k === i && styles.dotOn]} />
            ))}
          </View>
          <Button label={t(last ? 'tour.done' : 'tour.next')} onPress={() => (last ? close() : setI(i + 1))} />
          {!last && (
            <Pressable accessibilityRole="button" onPress={close} hitSlop={10}>
              <Text style={styles.skip}>{t('tour.skip')}</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(20,16,40,0.55)', justifyContent: 'flex-end', padding: 16 },
  card: { backgroundColor: palette.white, borderRadius: 24, padding: 22, gap: 12, alignItems: 'center' },
  title: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.ink800, textAlign: 'center' },
  body: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: palette.ink700, textAlign: 'center' },
  dots: { flexDirection: 'row', gap: 6, marginVertical: 4 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: palette.ink100 },
  dotOn: { backgroundColor: palette.violet600, width: 18 },
  skip: { fontFamily: fonts.semibold, fontSize: 14.5, color: palette.ink700, marginTop: 4 },
});
