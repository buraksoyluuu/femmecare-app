import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useIsPro, useSetting } from '@/features/platform/api';
import { canShowAd, type AdCaps } from '@/features/pro/rules';
import { useProStore } from '@/features/pro/store';
import { toISODate } from '@/features/onboarding/model';
import { fonts, palette } from '@/theme/tokens';

import { Banner } from './Banner';

/**
 * AD1–AD4 reklam alanı (yalnızca ücretsiz, ilk günden itibaren, günde ≤3, yalnızca bağlamsal).
 * Sağlık verisi reklam hedeflemesinde kullanılmaz: alan yalnızca yerleşim yeri ("today", "article"…) bilir.
 * AdMob banner (kişiselleştirilmemiş); yüklenemezse ya da kimlik yoksa kendi tanıtım kartımız (PRO) gösterilir.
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
  const [house, setHouse] = useState(false);
  const fallback = useCallback(() => setHouse(true), []);
  if (!visible || pro) return null;
  if (!house)
    return (
      <View style={styles.adWrap} accessibilityLabel={t('ads.label')}>
        <Text style={styles.tag}>{t('ads.label')}</Text>
        <Banner onFail={fallback} />
      </View>
    );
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
  adWrap: { alignItems: 'center', gap: 4 },
  card: { backgroundColor: palette.violet50, borderRadius: 16, padding: 14, gap: 6 },
  tag: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.ink500, letterSpacing: 0.5 },
  title: { fontFamily: fonts.extrabold, fontSize: 14.5, color: palette.violet600 },
  sub: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink600 },
});
