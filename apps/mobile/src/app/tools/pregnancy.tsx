import * as Print from 'expo-print';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { useProfile } from '@/features/cycle/api';
import { Button } from '@/components/fc/Button';
import { useIsPro } from '@/features/platform/api';
import { openPaywall } from '@/features/pro/paywall';
import { useToolMutations } from '@/features/tools/api';
import { packDates, posterHtml, POSTER_THEMES, type PosterTheme } from '@/features/tools/poster';
import { pregnancyInfo } from '@/features/tools/pregnancy';
import { fonts, palette } from '@/theme/tokens';

/** Gebelik haftası (Hafta Kartı + meyve) ve gebelik araçları. ⚕️ */
export default function PregnancyTools() {
  const { t, i18n } = useTranslation();
  const profile = useProfile();
  const lmp = profile.data?.pregnancy_lmp;
  const info = lmp ? pregnancyInfo(lmp, new Date()) : null;
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';
  const pro = useIsPro();
  const [theme, setTheme] = useState<PosterTheme>('rose');
  const appts = useToolMutations('appointments');

  const poster = async () => {
    if (!pro) return openPaywall('pregnancy');
    if (!lmp || !info) return;
    const { uri } = await Print.printToFileAsync({ html: posterHtml({ lmp, currentWeek: info.week, theme, name: profile.data?.display_name ?? null, t, locale }) });
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
  };
  const addPack = async () => {
    if (!pro) return openPaywall('pregnancy');
    if (!lmp) return;
    const items = packDates(lmp, new Date());
    for (const a of items) await appts.insert.mutateAsync({ starts_at: a.at.toISOString(), title: t(`tools.pack.${a.key}`), remind_min: 1440, note: t('tools.pack.note') });
    Alert.alert(t('tools.pack.added', { n: items.length }));
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('tools.pregnancy.title')} />
      <ScrollView contentContainerStyle={styles.body}>
        {info ? (
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/tools/week/[n]', params: { n: String(info.week) } })} style={styles.hero}>
            <Text style={styles.fruit} accessibilityLabel={t(`tools.fruit.${info.card.fruit}`)}>
              {info.card.emoji}
            </Text>
            <Text style={styles.week}>{t('tools.pregnancy.week', { w: info.week, d: info.day })}</Text>
            <Text style={styles.sub}>
              {t('tools.pregnancy.size', { fruit: t(`tools.fruit.${info.card.fruit}`) })}
              {info.card.g > 0 ? ` · ~${info.card.cm} cm · ~${info.card.g >= 1000 ? `${(info.card.g / 1000).toFixed(1)} kg` : `${info.card.g} g`}` : ''}
            </Text>
            <View style={styles.stats}>
              <Stat label={t('tools.pregnancy.trimester')} value={`${info.trimester}.`} />
              <Stat label={t('tools.pregnancy.due')} value={info.due.toLocaleDateString(locale, { day: 'numeric', month: 'short' })} />
              <Stat label={t('tools.pregnancy.left')} value={t('tools.pregnancy.days', { n: info.daysLeft })} />
            </View>
            <Text style={styles.link}>{t('tools.week.explore')} ›</Text>
            <Text style={styles.disclaimer}>⚕️ {t('tools.pregnancy.disclaimer')}</Text>
          </Pressable>
        ) : (
          <Text style={styles.sub}>{t('tools.pregnancy.noLmp')}</Text>
        )}
        <View style={styles.quick}>
          <Quick emoji="🗓️" label={t('tools.months.title')} onPress={() => router.push('/tools/months')} />
          <Quick emoji="🍓" label={t('tools.collection.title')} onPress={() => router.push('/tools/collection')} />
        </View>
        <Tool emoji="👣" title={t('tools.kicks.title')} sub={t('tools.kicks.sub')} to="/tools/kicks" />
        <Tool emoji="⏱️" title={t('tools.contractions.title')} sub={t('tools.contractions.sub')} to="/tools/contractions" />
        <Tool emoji="🗓️" title={t('tools.appointments.title')} sub={t('tools.appointments.sub')} to="/tools/appointments" />
        <Tool emoji="🌸" title={t('tools.kegel.title')} sub={t('tools.kegel.sub')} to="/tools/kegel" />
        {info && (
          <View style={styles.proCard}>
            <Text style={styles.toolTitle}>✨ {t('tools.poster.title')}</Text>
            <View style={styles.themes}>
              {(Object.keys(POSTER_THEMES) as PosterTheme[]).map((k) => (
                <Pressable key={k} accessibilityRole="radio" accessibilityLabel={k} accessibilityState={{ selected: theme === k }} onPress={() => setTheme(k)}
                  style={[styles.swatch, { backgroundColor: POSTER_THEMES[k].accent }, theme === k && styles.swatchOn]} />
              ))}
            </View>
            <Button label={pro ? t('tools.poster.create') : `✨ ${t('tools.poster.create')}`} kind={pro ? 'primary' : 'soft'} onPress={poster} />
            <Button label={pro ? t('tools.pack.add') : `✨ ${t('tools.pack.add')}`} kind="light" onPress={addPack} loading={appts.insert.isPending} />
          </View>
        )}
        <View style={styles.warn}>
          <Text style={styles.warnTitle}>🚨 {t('tools.pregnancy.whenTitle')}</Text>
          <Text style={styles.warnBody}>{t('tools.pregnancy.whenBody')}</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={() => router.push('/tools/end-pregnancy')} style={{ alignSelf: 'center', padding: 8 }}>
          <Text style={styles.endLink}>{t('tools.end.entry')}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Quick({ emoji, label, onPress }: { emoji: string; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.quickItem}>
      <Text style={{ fontSize: 22 }}>{emoji}</Text>
      <Text style={styles.quickText}>{label}</Text>
    </Pressable>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export function Tool({ emoji, title, sub, to }: { emoji: string; title: string; sub: string; to: '/tools/kicks' | '/tools/contractions' | '/tools/appointments' | '/tools/peri' | '/tools/kegel' | '/report' }) {
  return (
    <Pressable accessibilityRole="button" style={styles.tool} onPress={() => router.push(to)}>
      <Text style={styles.toolEmoji}>{emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.toolTitle}>{title}</Text>
        <Text style={styles.toolSub}>{sub}</Text>
      </View>
      <Text style={styles.chev}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 12, paddingBottom: 40 },
  hero: { backgroundColor: palette.white, borderRadius: 22, padding: 20, alignItems: 'center', gap: 8 },
  fruit: { fontSize: 64 },
  week: { fontFamily: fonts.extrabold, fontSize: 20, color: palette.ink800 },
  sub: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink600, textAlign: 'center' },
  stats: { flexDirection: 'row', gap: 8, marginTop: 6 },
  stat: { flex: 1, backgroundColor: palette.rose100, borderRadius: 14, padding: 10, alignItems: 'center' },
  statValue: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.rose700 },
  statLabel: { fontFamily: fonts.medium, fontSize: 10, color: palette.ink600 },
  disclaimer: { fontFamily: fonts.medium, fontSize: 10.5, color: palette.ink500, textAlign: 'center' },
  link: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.rose500 },
  quick: { flexDirection: 'row', gap: 10 },
  quickItem: { flex: 1, backgroundColor: palette.white, borderRadius: 16, padding: 12, alignItems: 'center', gap: 4 },
  quickText: { fontFamily: fonts.bold, fontSize: 12, color: palette.ink800, textAlign: 'center' },
  endLink: { fontFamily: fonts.semibold, fontSize: 12, color: palette.ink500, textDecorationLine: 'underline' },
  tool: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: palette.white, borderRadius: 18, padding: 14 },
  toolEmoji: { fontSize: 26 },
  toolTitle: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.ink800 },
  toolSub: { fontFamily: fonts.medium, fontSize: 11.5, color: palette.ink500 },
  chev: { fontFamily: fonts.bold, fontSize: 18, color: palette.ink400 },
  proCard: { backgroundColor: palette.violet50, borderRadius: 18, padding: 14, gap: 10 },
  themes: { flexDirection: 'row', gap: 10 },
  swatch: { width: 30, height: 30, borderRadius: 15 },
  swatchOn: { borderWidth: 3, borderColor: palette.white, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 3, elevation: 2 },
  warn: { backgroundColor: palette.rose100, borderRadius: 16, padding: 14, gap: 4 },
  warnTitle: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.red600 },
  warnBody: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 18, color: palette.ink700 },
});
