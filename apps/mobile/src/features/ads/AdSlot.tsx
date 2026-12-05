import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useIsPro, useSetting } from '@/features/platform/api';
import { canShowAd, type AdCaps } from '@/features/pro/rules';
import { useProStore } from '@/features/pro/store';
import { toISODate } from '@/features/onboarding/model';
import { fonts, palette } from '@/theme/tokens';

/**
 * AD1–AD4 reklam alanı (yalnızca ücretsiz, ilk 7 gün yok, günde ≤3, yalnızca bağlamsal).
 * Sağlık verisi reklam hedeflemesinde kullanılmaz: alan yalnızca yerleşim yeri ("today", "article"…) bilir.
 * Reklam SDK'sı bağlanana kadar kendi tanıtım kartımızı (PRO / partner) gösterir.
 */
export function AdSlot({ placement }: { placement: 'today' | 'article' | 'community' }) {
  const { t } = useTranslation();
  const pro = useIsPro();
  const caps = useSetting<AdCaps>('ads');
  const store = useProStore();
  const today = toISODate(new Date());
  const shown = store.ads.day === today ? store.ads.count : 0;
  // Karar bileşen ömrü boyunca bir kez verilir; gösterim bir kez sayılır.
  const [visible] = useState(() => canShowAd(shown, caps.data ?? null, store.installedAt, Date.now(), pro));
  const counted = useRef(false);
  useEffect(() => {
    if (visible && !counted.current) {
      counted.current = true;
      store.set({ ads: { day: today, count: shown + 1 } });
    }
  }, [visible, store, today, shown]);
  if (!visible || pro) return null;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/paywall', params: { trigger: 'proactive' } })}
      style={styles.card}
    >
      <Text style={styles.tag}>{t('ads.label')}</Text>
      <View>
        <Text style={styles.title}>✨ {t(`ads.house.${placement}`)}</Text>
        <Text style={styles.sub}>{t('ads.houseSub')}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: palette.violet50, borderRadius: 16, padding: 14, gap: 6 },
  tag: { fontFamily: fonts.bold, fontSize: 11, color: palette.ink500, letterSpacing: 0.5 },
  title: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.violet600 },
  sub: { fontFamily: fonts.medium, fontSize: 11, color: palette.ink600 },
});
