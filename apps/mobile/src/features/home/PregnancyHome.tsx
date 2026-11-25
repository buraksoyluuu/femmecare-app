import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useToolList } from '@/features/tools/api';
import { pregnancyInfo } from '@/features/tools/pregnancy';
import { stageFor } from '@/features/tools/weeks';
import { fonts, palette } from '@/theme/tokens';

const fmtWeight = (g: number) => (g >= 1000 ? `${(g / 1000).toFixed(1)} kg` : `${g} g`);

/**
 * 05 Gebelik · Bebeğim (FR1 hero + kısayollar + yaklaşan randevu + partner & çift alanı).
 * ⚕️ Ölçüler ortalama değerlerdir; jinekolog onayı gerekir.
 */
export function PregnancyHome({ lmp }: { lmp: string | null }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';
  const appts = useToolList('appointments', { ascending: true });
  const [now] = useState(() => Date.now());
  if (!lmp) {
    return (
      <Pressable accessibilityRole="button" onPress={() => router.push('/tools/pregnancy')} style={styles.card}>
        <Text style={styles.cardTitle}>🤰 {t('pregHome.setDate')}</Text>
        <Text style={styles.muted}>{t('pregHome.setDateSub')}</Text>
      </Pressable>
    );
  }
  const info = pregnancyInfo(lmp, new Date(now));
  const fruit = t(`tools.fruit.${info.card.fruit}`);
  const stage = stageFor(info.week);
  const next = (appts.data ?? []).find((a) => new Date(a.starts_at).getTime() > now);

  return (
    <View style={{ gap: 12 }}>
      {/* FR1 Bebeğin bu hafta */}
      <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/tools/week/[n]', params: { n: String(info.week) } })} style={styles.hero}>
        <Text style={styles.heroKicker}>{t('pregHome.kicker', { tri: info.trimester, w: info.week })}</Text>
        <View style={styles.heroTop}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.heroLabel}>{t('pregHome.thisWeek')}</Text>
            <Text style={styles.heroTitle}>{t('pregHome.size', { fruit })}</Text>
            {info.card.g > 0 && <Text style={styles.heroSub}>📏 ~{info.card.cm} cm · ⚖️ ~{fmtWeight(info.card.g)}</Text>}
          </View>
          <Text style={styles.heroEmoji} accessibilityLabel={fruit}>{info.card.emoji}</Text>
        </View>
        <View style={styles.heroRow}>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatLabel}>{t('pregHome.left')}</Text>
            <Text style={styles.heroStatValue}>{t('pregHome.days', { n: info.daysLeft })}</Text>
          </View>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatLabel}>{t('pregHome.due')}</Text>
            <Text style={styles.heroStatValue}>{info.due.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
          </View>
        </View>
        <View style={styles.heroRow}>
          <Text style={styles.heroBtn}>{t('tools.week.explore')}</Text>
          <Text style={[styles.heroBtn, styles.heroBtnGlass]}>↗ {t('tools.week.share')}</Text>
        </View>
      </Pressable>

      {/* Bebeğinde / sende bu hafta (kısa) */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>👶 {t('tools.week.babyTitle')}</Text>
        <Text style={styles.line}>• {t(`tools.week.stage.${stage.id}.baby1`)}</Text>
        <Text style={styles.cardTitle}>🤰 {t('tools.week.bodyTitle')}</Text>
        <Text style={styles.line}>• {t(`tools.week.stage.${stage.id}.body1`)}</Text>
        <Text style={styles.tip}>💡 {t(`tools.week.stage.${stage.id}.tip`)}</Text>
      </View>

      {/* Kısayollar */}
      <View style={styles.grid}>
        <Tile emoji="⏱️" title={t('tools.contractions.title')} onPress={() => router.push('/tools/contractions')} />
        <Tile emoji="🗓️" title={t('tools.months.title')} onPress={() => router.push('/tools/months')} />
        <Tile emoji="👣" title={t('tools.kicks.title')} onPress={() => router.push('/tools/kicks')} />
        <Tile emoji="🍓" title={t('tools.collection.title')} onPress={() => router.push('/tools/collection')} />
      </View>

      {/* Yaklaşan randevu */}
      <Pressable accessibilityRole="button" onPress={() => router.push('/tools/appointments')} style={styles.card}>
        <Text style={styles.cardTitle}>🩺 {t('pregHome.nextAppt')}</Text>
        <Text style={styles.muted}>
          {next
            ? `${next.title} · ${new Date(next.starts_at).toLocaleString(locale, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}`
            : t('pregHome.noAppt')}
        </Text>
      </Pressable>

      {/* Partner & çift alanı */}
      <View style={styles.partner}>
        <Text style={styles.partnerKicker}>{t('pregHome.partnerKicker')}</Text>
        <Text style={styles.cardTitle}>{t('partner.preview.open')}</Text>
        <Text style={styles.muted}>{t('pregHome.partnerTip')}</Text>
        <View style={styles.heroRow}>
          <Pressable accessibilityRole="button" onPress={() => router.push('/partner')} style={styles.pill}>
            <Text style={styles.pillText}>{t('pregHome.shareCode')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.push('/partner-games')} style={[styles.pill, styles.pillDark]}>
            <Text style={[styles.pillText, { color: palette.white }]}>{t('games.entry')}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function Tile({ emoji, title, onPress }: { emoji: string; title: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.tile}>
      <Text style={{ fontSize: 22 }}>{emoji}</Text>
      <Text style={styles.tileText} numberOfLines={2}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: '#C2577A', borderRadius: 22, padding: 18, gap: 10 },
  heroKicker: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.8, color: 'rgba(255,255,255,0.85)', textTransform: 'uppercase' },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroLabel: { fontFamily: fonts.semibold, fontSize: 12, color: 'rgba(255,255,255,0.85)' },
  heroTitle: { fontFamily: fonts.extrabold, fontSize: 20, color: palette.white },
  heroSub: { fontFamily: fonts.medium, fontSize: 12, color: 'rgba(255,255,255,0.9)' },
  heroEmoji: { fontSize: 64 },
  heroRow: { flexDirection: 'row', gap: 8 },
  heroStat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 14, padding: 10, gap: 2 },
  heroStatLabel: { fontFamily: fonts.medium, fontSize: 11, color: 'rgba(255,255,255,0.85)' },
  heroStatValue: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.white },
  heroBtn: { flex: 1, textAlign: 'center', fontFamily: fonts.extrabold, fontSize: 13, color: '#C2577A', backgroundColor: palette.white, borderRadius: 14, paddingVertical: 10, overflow: 'hidden' },
  heroBtnGlass: { color: palette.white, backgroundColor: 'rgba(255,255,255,0.2)' },
  card: { backgroundColor: palette.white, borderRadius: 18, padding: 14, gap: 6 },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.ink800 },
  muted: { fontFamily: fonts.medium, fontSize: 12, color: palette.ink500, lineHeight: 17 },
  line: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink700, lineHeight: 18 },
  tip: { fontFamily: fonts.semibold, fontSize: 12, color: palette.violet600, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '47.5%', backgroundColor: palette.white, borderRadius: 16, padding: 14, gap: 6 },
  tileText: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.ink800 },
  partner: { backgroundColor: '#FDE9EC', borderRadius: 18, padding: 14, gap: 6 },
  partnerKicker: { fontFamily: fonts.bold, fontSize: 10.5, letterSpacing: 0.8, color: palette.rose700 },
  pill: { flex: 1, backgroundColor: palette.white, borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
  pillDark: { backgroundColor: palette.ink800 },
  pillText: { fontFamily: fonts.bold, fontSize: 12, color: palette.ink800 },
});
