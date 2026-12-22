import { features } from '@/config/features';
import { Feather } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { PurchasesOffering, PurchasesPackage } from 'react-native-purchases';
import { SafeAreaView } from 'react-native-safe-area-context';
import { track } from '@/features/analytics';

import { Button } from '@/components/fc/Button';
import { Luna } from '@/components/fc/Luna';
import { pk, useEntitlements, useIsAccount, useSetting } from '@/features/platform/api';
import { supabase } from '@/lib/supabase';
import { buy, getOffering, purchasesAvailable, restore, storeHasPro } from '@/features/pro/purchases';
import { DEFAULT_CAPS, PRO_FEATURES, recordDismiss, type PaywallCaps } from '@/features/pro/rules';
import { useProStore } from '@/features/pro/store';
import { rewardedAvailable, showRewarded } from '@/features/ads/rewarded';
import { useClaimBonus, useLunaQuota } from '@/features/luna/api';
import { openAccountGate } from '@/lib/gate';
import { fonts, palette } from '@/theme/tokens';

/** PR1 paywall · PR2 başarı · PR3 geri yükle. Tek abonelik iki kişi (partner). */
export default function Paywall() {
  const { t } = useTranslation();
  const { trigger } = useLocalSearchParams<{ trigger?: string }>();
  useEffect(() => {
    track('paywall_view', { trigger: trigger ?? 'none' });
  }, [trigger]);
  const qc = useQueryClient();
  const ent = useEntitlements();
  const account = useIsAccount();
  const caps = useSetting<PaywallCaps>('paywall');
  const lunaCfg = useSetting<{ video_bonus_per_day: number }>('luna_limits');
  const ads = useSetting<{ enabled: boolean }>('ads');
  const quota = useLunaQuota();
  const bonus = useClaimBonus();
  const [offering, setOffering] = useState<PurchasesOffering | null>(null);
  const [sel, setSel] = useState<PurchasesPackage | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const visibleFeatures = orderFeatures(PRO_FEATURES.filter((f) => (f !== 'expert' || features.expert) && (f !== 'partner' || features.partner)), trigger);

  // Madde 6: zaten aboneyse satın almayı hiç başlatma — mağazadan doğrula, arayüzü güncelle.
  useEffect(() => {
    void storeHasPro().then((has) => {
      if (has) qc.setQueriesData({ queryKey: pk.entitlements }, (old: object | undefined) => ({ ...(old ?? {}), pro: true, own: true }));
    });
  }, [qc]);

  useEffect(() => {
    if (!purchasesAvailable) return;
    getOffering()
      .then((o) => {
        setOffering(o);
        setSel(o?.annual ?? o?.availablePackages[0] ?? null);
      })
      .catch(() => setErr(t('pro.loadError')));
  }, [t]);

  const close = () => {
    if (!success) {
      track('paywall_close', { trigger: trigger ?? 'none' });
      const s = useProStore.getState();
      s.set(recordDismiss(s, Date.now(), { ...DEFAULT_CAPS, ...(caps.data ?? {}) }));
    }
    router.back();
  };

  // Onay uzun sürerse bilgi ver (iptal etmeden, yanlış "ödeme alınmadı" demeden).
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!busy) return;
    const id = setTimeout(() => setSlow(true), 20_000);
    return () => clearTimeout(id);
  }, [busy]);

  const purchase = async () => {
    if (!account) return openAccountGate('pro');
    if (!sel) return;
    setBusy(true);
    setSlow(false);
    setErr(null);
    try {
      if (await storeHasPro()) {
        qc.setQueriesData({ queryKey: pk.entitlements }, (old: object | undefined) => ({ ...(old ?? {}), pro: true, own: true }));
        qc.invalidateQueries({ queryKey: pk.entitlements });
        return;
      }
      track('purchase_start', { plan: sel.packageType ?? 'unknown', trigger: trigger ?? 'none' });
      const r = await buy(sel);
      if (r === 'ok-active') {
        // Mağaza onayı geldi: PRO'yu hemen aç; sunucu (webhook) arka planda eşitlenir, ekran beklemez.
        qc.setQueriesData({ queryKey: pk.entitlements }, (old: object | undefined) => ({ ...(old ?? {}), pro: true, own: true }));
        track('purchase_success', { plan: sel.packageType ?? 'unknown' });
        setSuccess(true);
        void (async () => {
          for (let i = 0; i < 10; i++) {
            await new Promise((res) => setTimeout(res, 2000));
            const { data } = await supabase.rpc('my_entitlements');
            if ((data as { pro?: boolean } | null)?.pro) break;
          }
          qc.invalidateQueries();
        })();
      } else if (r === 'ok') {
        // Mağaza henüz yetkiyi döndürmediyse (nadir) sunucuyu kısa aralıklarla kontrol et.
        for (let i = 0; i < 6; i++) {
          await new Promise((res) => setTimeout(res, 1500));
          const e = await qc.fetchQuery({ queryKey: [...pk.entitlements, 'poll', i], queryFn: async () => (await ent.refetch()).data });
          if (e?.pro) break;
        }
        qc.invalidateQueries();
        setSuccess(true);
      }
    } catch (e) {
      // Mağaza hata verse de yetki oluşmuş olabilir: önce kontrol, sonra (yoksa) nötr hata.
      if (await storeHasPro()) {
        qc.setQueriesData({ queryKey: pk.entitlements }, (old: object | undefined) => ({ ...(old ?? {}), pro: true, own: true }));
        setSuccess(true);
      } else {
        track('purchase_fail', { plan: sel?.packageType ?? 'unknown', reason: e instanceof Error ? e.name.slice(0, 40) : 'unknown' });
        setErr(t('pro.purchaseError'));
      }
    } finally {
      setBusy(false);
    }
  };

  if (success || ent.data?.pro) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <Luna size={80} look="pro" />
        <Text style={styles.title}>{t(success ? 'pro.successTitle' : 'pro.activeTitle')}</Text>
        <Text style={styles.sub}>{ent.data?.own === false && ent.data?.partner ? t('pro.viaPartner') : t('pro.successBody')}</Text>
        <Button label={t('common.done')} onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  const videoOk = rewardedAvailable && trigger === 'luna_limit' && ads.data?.enabled && quota.data?.bonus_available && (lunaCfg.data?.video_bonus_per_day ?? 0) > 0;

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} hitSlop={12} onPress={close}>
          <Feather name="x" size={22} color={palette.ink600} />
        </Pressable>
        <Text style={styles.restore} onPress={async () => { setBusy(true); try { await restore(); await ent.refetch(); } finally { setBusy(false); } }}>
          {t('pro.restore')}
        </Text>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Luna size={64} look="pro" />
        <Text style={styles.title}>{trigger === 'luna_limit' ? t('pro.lunaLimitTitle') : t('pro.title')}</Text>
        <Text style={styles.sub}>{trigger === 'luna_limit' ? t('pro.lunaLimitBody') : t('pro.sub')}</Text>
        <View style={styles.features}>
          {/* B-37: en etkili 4 madde önde; gerisi "Tümünü gör" altında. */}
          {visibleFeatures.slice(0, showAll ? undefined : TOP_FEATURES).map((f) => (
            <View key={f} style={styles.feature}>
              <Text style={styles.check}>✓</Text>
              <Text style={styles.featureText}>{t(`pro.features.${f}`)}</Text>
            </View>
          ))}
          {!showAll && visibleFeatures.length > TOP_FEATURES && (
            <Pressable accessibilityRole="button" onPress={() => setShowAll(true)} hitSlop={8}>
              <Text style={styles.more}>{t('pro.seeAll', { n: visibleFeatures.length - TOP_FEATURES })}</Text>
            </Pressable>
          )}
        </View>
        <Text style={styles.freeNote}>{t('pro.freeNote')}</Text>

        {!purchasesAvailable ? (
          <Text style={styles.unavailable}>{t('pro.unavailable')}</Text>
        ) : !offering ? (
          err ? <Text style={styles.err}>{err}</Text> : <ActivityIndicator color={palette.violet600} />
        ) : (
          offering.availablePackages.map((p) => (
            <Pressable key={p.identifier} accessibilityRole="radio" accessibilityState={{ selected: sel?.identifier === p.identifier }} aria-selected={sel?.identifier === p.identifier} onPress={() => setSel(p)} style={[styles.pkg, sel?.identifier === p.identifier && styles.pkgOn]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.pkgTitle}>{t(`pro.pkg.${p.packageType}`, { defaultValue: p.product.title })}</Text>
                {/* App Store 3.1.2(c): abonelik adı, süresi ve fiyatı açıkça */}
                <Text style={styles.pkgSub}>{t(`pro.len.${p.packageType}`, { defaultValue: p.product.title })}</Text>
                {p.packageType === 'ANNUAL' && p.product.pricePerMonthString && (
                  <Text style={styles.pkgSub}>
                    {t('pro.perMonth', { price: p.product.pricePerMonthString })}
                    {savingVsMonthly(offering.availablePackages, p) ? ` · ${t('pro.save', { n: savingVsMonthly(offering.availablePackages, p) })}` : ''}
                  </Text>
                )}
                {p.product.introPrice?.price === 0 && (
                  <Text style={styles.trial}>
                    {t('pro.trial', { n: p.product.introPrice.periodNumberOfUnits, unit: t(`pro.unit.${p.product.introPrice.periodUnit}`), price: p.product.priceString })}
                  </Text>
                )}
              </View>
              <Text style={styles.price}>
                {p.product.priceString}
                {t(`pro.per.${p.packageType}`, { defaultValue: '' })}
              </Text>
            </Pressable>
          ))
        )}
        {err && offering && <Text style={styles.err}>{err}</Text>}
        <Text style={styles.legal}>{t('pro.legal')}</Text>
        <View style={styles.links}>
          <Text style={styles.link} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terms' } })}>{t('legal.terms')}</Text>
          <Text style={styles.link} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy' } })}>{t('legal.privacy')}</Text>
          <Text style={styles.link} onPress={() => Linking.openURL('https://www.apple.com/legal/internet-services/itunes/dev/stdeula/')}>EULA</Text>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        {purchasesAvailable && <Button label={busy ? t('pro.processing') : account ? t('pro.cta') : t('pro.ctaAccount')} onPress={purchase} loading={busy} disabled={!sel && account} />}
        {busy && <Text style={styles.processing}>{slow ? t('pro.processingSlow') : t('pro.processing')}</Text>}
        {err && !busy && purchasesAvailable && <Button kind="ghost" label={t('pro.retry')} onPress={purchase} />}
        {videoOk && (
          <Button
            label={t('pro.video')}
            kind="light"
            loading={bonus.isPending}
            onPress={async () => (await showRewarded()) && bonus.mutate(undefined, { onSuccess: () => router.back() })}
          />
        )}
        <Button label={t('pro.notNow')} kind="ghost" onPress={close} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  processing: { textAlign: 'center', fontFamily: fonts.semibold, fontSize: 14, color: palette.ink700 },
  trial: { fontFamily: fonts.bold, fontSize: 13, color: palette.violet600, marginTop: 2 },
  screen: { flex: 1, backgroundColor: palette.white },
  center: { alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 10 },
  restore: { fontFamily: fonts.bold, fontSize: 14, color: palette.violet600 },
  body: { padding: 22, gap: 14, alignItems: 'center' },
  title: { fontFamily: fonts.extrabold, fontSize: 22, color: palette.ink800, textAlign: 'center' },
  sub: { fontFamily: fonts.medium, fontSize: 15, color: palette.ink600, textAlign: 'center', lineHeight: 20 },
  features: { alignSelf: 'stretch', gap: 8, backgroundColor: palette.violet50, borderRadius: 18, padding: 16 },
  feature: { flexDirection: 'row', gap: 10 },
  check: { fontFamily: fonts.extrabold, color: palette.violet600 },
  featureText: { flex: 1, fontFamily: fonts.semibold, fontSize: 14.5, lineHeight: 20, color: palette.ink800 },
  more: { fontFamily: fonts.bold, fontSize: 14, color: palette.violet600, marginTop: 2 },
  freeNote: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink600, textAlign: 'center' },
  pkg: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: palette.line, borderRadius: 16, padding: 14 },
  pkgOn: { borderColor: palette.violet600, backgroundColor: palette.violet50 },
  pkgTitle: { fontFamily: fonts.extrabold, fontSize: 16, color: palette.ink800 },
  pkgSub: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink600 },
  price: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
  unavailable: { fontFamily: fonts.medium, fontSize: 13.5, color: palette.ink600, textAlign: 'center' },
  err: { fontFamily: fonts.semibold, fontSize: 12, color: palette.red600, textAlign: 'center' },
  legal: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: palette.ink600, textAlign: 'center' },
  links: { flexDirection: 'row', gap: 16 },
  link: { fontFamily: fonts.bold, fontSize: 13, color: palette.ink600 },
  footer: { padding: 15, gap: 6 },
});

const TOP_FEATURES = 4;
/** Tetikleyen özellik (ör. luna_limit → luna) listenin başına gelir; kullanıcı neden burada olduğunu ilk satırda görür. */
const TRIGGER_FEATURE: Record<string, string> = { luna_limit: 'luna', luna: 'luna', insights: 'insights', report: 'report', wardrobe: 'wardrobe', peri: 'peri' };
function orderFeatures<T extends string>(list: readonly T[], trigger?: string): T[] {
  const first = trigger ? TRIGGER_FEATURE[trigger] : undefined;
  if (!first || !list.includes(first as T)) return [...list];
  return [first as T, ...list.filter((f) => f !== first)];
}

/** Yıllık paketin aylığa göre yüzde tasarrufu (mağaza fiyatlarından). */
function savingVsMonthly(pkgs: { packageType: string; product: { price: number } }[], annual: { product: { price: number } }) {
  const m = pkgs.find((x) => x.packageType === 'MONTHLY');
  if (!m || m.product.price <= 0) return 0;
  const pct = Math.round((1 - annual.product.price / (m.product.price * 12)) * 100);
  return pct >= 5 ? pct : 0;
}
