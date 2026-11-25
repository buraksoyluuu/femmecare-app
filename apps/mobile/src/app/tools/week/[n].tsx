import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { type ComponentRef, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';

import { Button } from '@/components/fc/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useProfile } from '@/features/cycle/api';
import { pregnancyInfo, WEEKS } from '@/features/tools/pregnancy';
import { clampWeek, MAX_WEEK, MIN_WEEK, stageFor, trimesterOf } from '@/features/tools/weeks';
import { fonts, palette } from '@/theme/tokens';

const fmtWeight = (g: number) => (g >= 1000 ? `${(g / 1000).toFixed(1)} kg` : `${g} g`);

/** FR2/A2 hafta detayı + FR4 paylaşım kartı (9:16). ⚕️ */
export default function WeekDetail() {
  const { n } = useLocalSearchParams<{ n: string }>();
  const { t } = useTranslation();
  const profile = useProfile();
  const lmp = profile.data?.pregnancy_lmp;
  const info = lmp ? pregnancyInfo(lmp, new Date()) : null;
  const week = clampWeek(Number(n) || info?.week || MIN_WEEK);
  const card = WEEKS[week];
  const stage = stageFor(week);
  const isCurrent = info?.week === week;
  const [share, setShare] = useState(false);
  const [hideNumbers, setHideNumbers] = useState(true);
  const shot = useRef<ComponentRef<typeof View>>(null);
  const fruit = t(`tools.fruit.${card.fruit}`);

  const go = (w: number) => router.setParams({ n: String(clampWeek(w)) });
  const doShare = async () => {
    if (!shot.current) return;
    const uri = await captureRef(shot.current as never, { format: 'png', quality: 1 });
    await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: t('tools.week.share') });
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('tools.week.title', { w: week })} />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.nav}>
          <Pressable accessibilityRole="button" disabled={week <= MIN_WEEK} onPress={() => go(week - 1)} hitSlop={10}>
            <Text style={[styles.navText, week <= MIN_WEEK && styles.navOff]}>‹ {week - 1 >= MIN_WEEK ? `${week - 1} · ${WEEKS[week - 1].emoji}` : ''}</Text>
          </Pressable>
          <Text style={styles.navNow}>{t('tools.week.trimester', { n: trimesterOf(week) })}</Text>
          <Pressable accessibilityRole="button" disabled={week >= MAX_WEEK} onPress={() => go(week + 1)} hitSlop={10}>
            <Text style={[styles.navText, week >= MAX_WEEK && styles.navOff]}>{week + 1 <= MAX_WEEK ? `${week + 1} · ${WEEKS[week + 1].emoji}` : ''} ›</Text>
          </Pressable>
        </View>

        <View style={styles.hero}>
          <Text style={styles.emoji} accessibilityLabel={fruit}>{card.emoji}</Text>
          <Text style={styles.kicker}>{t('tools.week.kicker', { w: week })}</Text>
          <Text style={styles.title}>{t('tools.week.size', { fruit })}</Text>
          {card.g > 0 && <Text style={styles.sub}>📏 ~{card.cm} cm · ⚖️ ~{fmtWeight(card.g)}</Text>}
          {isCurrent && info && <Text style={styles.badge}>{t('tools.week.left', { n: info.daysLeft })}</Text>}
        </View>

        <Section icon="👶" title={t('tools.week.babyTitle')} lines={[t(`tools.week.stage.${stage.id}.baby1`), t(`tools.week.stage.${stage.id}.baby2`)]} />
        <Section icon="🤰" title={t('tools.week.bodyTitle')} lines={[t(`tools.week.stage.${stage.id}.body1`), t(`tools.week.stage.${stage.id}.body2`)]} />
        <View style={styles.tip}>
          <Text style={styles.tipText}>💡 {t('tools.week.tip')}: {t(`tools.week.stage.${stage.id}.tip`)}</Text>
        </View>

        <View style={styles.row}>
          <Button style={{ flex: 1 }} kind="light" label={`↗ ${t('tools.week.share')}`} onPress={() => setShare(true)} />
          <Button style={{ flex: 1 }} kind="soft" label={t('tools.months.title')} onPress={() => router.push('/tools/months')} />
        </View>
        <Text style={styles.disclaimer}>⚕️ {t('tools.pregnancy.disclaimer')}</Text>
      </ScrollView>

      {/* FR4 paylaşım kartı */}
      <Modal visible={share} transparent animationType="slide" onRequestClose={() => setShare(false)}>
        <Pressable style={styles.backdrop} onPress={() => setShare(false)} />
        <View style={styles.sheet}>
          <View ref={shot} collapsable={false} style={styles.story}>
            <Text style={styles.storyKicker}>{t('tools.week.kicker', { w: week })}</Text>
            <Text style={styles.storyEmoji}>{card.emoji}</Text>
            <Text style={styles.storyTitle}>{t('tools.week.storyTitle', { fruit })} 💜</Text>
            {!hideNumbers && card.g > 0 && (
              <Text style={styles.storySub}>
                ~{card.cm} cm{isCurrent && info ? ` · ${t('tools.week.left', { n: info.daysLeft })}` : ''}
              </Text>
            )}
            <Text style={styles.storyBrand}>FemmeCare</Text>
          </View>
          <View style={styles.toggle}>
            <Text style={styles.toggleText}>{t('tools.week.hideNumbers')}</Text>
            <Switch value={hideNumbers} onValueChange={setHideNumbers} trackColor={{ true: palette.rose500 }} />
          </View>
          <Button label={t('tools.week.share')} onPress={doShare} />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Section({ icon, title, lines }: { icon: string; title: string; lines: string[] }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{icon} {title}</Text>
      {lines.map((l) => (
        <Text key={l} style={styles.cardLine}>• {l}</Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 12, paddingBottom: 40 },
  nav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  navText: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.ink700 },
  navOff: { color: palette.ink300 },
  navNow: { fontFamily: fonts.bold, fontSize: 11, color: palette.rose700 },
  hero: { backgroundColor: palette.white, borderRadius: 22, padding: 20, alignItems: 'center', gap: 6 },
  emoji: { fontSize: 72 },
  kicker: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: palette.rose500 },
  title: { fontFamily: fonts.extrabold, fontSize: 19, color: palette.ink800, textAlign: 'center' },
  sub: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink600 },
  badge: { fontFamily: fonts.bold, fontSize: 11.5, color: palette.rose700, backgroundColor: palette.rose100, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, overflow: 'hidden' },
  card: { backgroundColor: palette.white, borderRadius: 18, padding: 14, gap: 6 },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.ink800 },
  cardLine: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 19, color: palette.ink700 },
  tip: { backgroundColor: palette.violet50, borderRadius: 16, padding: 14 },
  tipText: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 19, color: palette.ink800 },
  row: { flexDirection: 'row', gap: 10 },
  disclaimer: { fontFamily: fonts.medium, fontSize: 10.5, color: palette.ink500, textAlign: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { backgroundColor: palette.white, padding: 20, gap: 12, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingBottom: 34, alignItems: 'stretch' },
  story: { alignSelf: 'center', width: 216, height: 384, borderRadius: 22, backgroundColor: '#F6E3F0', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 18 },
  storyKicker: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1.5, color: palette.rose700 },
  storyEmoji: { fontSize: 88 },
  storyTitle: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.ink800, textAlign: 'center' },
  storySub: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.ink600 },
  storyBrand: { position: 'absolute', bottom: 14, fontFamily: fonts.extrabold, fontSize: 11, color: palette.rose500 },
  toggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggleText: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink700 },
});
