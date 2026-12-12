import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as MediaLibrary from 'expo-media-library/legacy';
import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { type ComponentRef, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';

import { features } from '@/config/features';
import { Luna } from '@/components/fc/Luna';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useProfile } from '@/features/cycle/api';
import { fmtCm, fmtWeight, headHeel, pregnancyInfo, WEEKS } from '@/features/tools/pregnancy';
import { usePregPrefs } from '@/features/tools/pregPrefs';
import { animalFor, clampWeek, type CompareTheme, MAX_WEEK, MIN_WEEK, stageFor, TODO_COUNT, trimesterOf, vegFor } from '@/features/tools/weeks';
import { fonts, palette } from '@/theme/tokens';
import { FruitArt } from '@/features/tools/FruitArt';

const THEMES: { id: CompareTheme; emoji: string }[] = [
  { id: 'fruit', emoji: '🍓' },
  { id: 'veg', emoji: '🥕' },
  { id: 'animal', emoji: '🐹' },
];

/**
 * FR2 hafta detayı (karşılaştırma teması dahil) + A2 hafta şeridi ve "Bu hafta yapılacaklar" + FR4 paylaşım kartı.
 * ⚕️ Ölçüler ve öneriler genel bilgidir; jinekolog onayı gerekir.
 */
export default function WeekDetail() {
  const { n, share: shareParam } = useLocalSearchParams<{ n: string; share?: string }>();
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';
  const profile = useProfile();
  const lmp = profile.data?.pregnancy_lmp;
  const [now] = useState(() => new Date());
  const info = lmp ? pregnancyInfo(lmp, now) : null;
  const week = clampWeek(Number(n) || info?.week || MIN_WEEK);
  const card = WEEKS[week];
  const stage = stageFor(week);
  const isCurrent = info?.week === week;
  const theme = usePregPrefs((s) => s.theme);
  const setTheme = usePregPrefs((s) => s.setTheme);
  const done = usePregPrefs((s) => s.done);
  const toggle = usePregPrefs((s) => s.toggle);
  const [share, setShare] = useState(shareParam === '1');
  const [hideNumbers, setHideNumbers] = useState(true); // FR4: sağlık verisi varsayılan minimum
  const shot = useRef<ComponentRef<typeof View>>(null);

  const item =
    theme === 'veg'
      ? { emoji: vegFor(week).emoji, name: t(`tools.veg.${vegFor(week).key}`) }
      : theme === 'animal'
        ? { emoji: animalFor(week).emoji, name: t(`tools.animal.${animalFor(week).key}`) }
        : { emoji: card.emoji, name: t(`tools.fruit.${card.fruit}`) };
  const cap = (s: string) => s.charAt(0).toLocaleUpperCase(locale) + s.slice(1);
  const go = (w: number) => router.setParams({ n: String(clampWeek(w)) });
  const chips = Array.from({ length: 5 }, (_, i) => Math.min(MAX_WEEK - 4, Math.max(MIN_WEEK, week - 2)) + i);

  const capture = async () => (shot.current ? captureRef(shot.current as never, { format: 'png', quality: 1 }) : null);
  const shareImage = async () => {
    const uri = await capture();
    if (uri) await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: t('tools.week.share') });
  };
  const save = async () => {
    // Android: galeri izni istemeden paylaşım sayfası açılır (Play fotoğraf/video izin politikası); kullanıcı oradan kaydeder.
    if (Platform.OS === 'android') {
      const u = await capture();
      if (u) await Sharing.shareAsync(u, { mimeType: 'image/png', dialogTitle: t('tools.week.share') });
      return;
    }
    const perm = await MediaLibrary.requestPermissionsAsync(true, ['photo']);
    if (!perm.granted) return Alert.alert(t('tools.week.saveDenied'));
    const uri = await capture();
    if (!uri) return;
    await MediaLibrary.saveToLibraryAsync(uri);
    Alert.alert(t('tools.week.saved'));
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('tools.week.title', { w: week })} />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.head}>
          <View style={styles.circle}>
            <FruitArt fruit={theme === 'fruit' ? card.fruit : undefined} emoji={item.emoji} size={52} label={item.name} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.kicker}>{t('tools.week.kicker', { w: week })} · {t('tools.week.trimesterKicker', { n: trimesterOf(week) })}</Text>
            <Text style={styles.title}>{t('tools.week.size', { fruit: item.name })}</Text>
            <Text style={styles.sub}>
              {t('tools.week.measure', { cm: fmtCm(card.cm), how: t(headHeel(week) ? 'tools.week.chl' : 'tools.week.crl'), g: (card.g > 0 ? '~' : '') + fmtWeight(card.g) })}
            </Text>
            {isCurrent && info && <Text style={styles.badge}>{t('tools.week.left', { n: info.daysLeft })}</Text>}
          </View>
        </View>

        {week === 20 && <Text style={styles.chlNote}>📏 {t('tools.week.chlNote')}</Text>}

        <View style={styles.compare}>
          <Text style={styles.compareLabel}>{t('tools.week.compare')}</Text>
          {THEMES.map((th) => (
            <Pressable
              key={th.id}
              accessibilityRole="button"
              accessibilityState={{ selected: theme === th.id }} aria-selected={theme === th.id}
              onPress={() => setTheme(th.id)}
              style={[styles.pill, theme === th.id && styles.pillOn]}
            >
              <Text style={[styles.pillText, theme === th.id && styles.pillTextOn]}>{th.emoji} {t(`tools.week.theme.${th.id}`)}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.chips}>
          {chips.map((w) => (
            <Pressable key={w} accessibilityRole="button" accessibilityState={{ selected: w === week }} aria-selected={w === week} onPress={() => go(w)} style={[styles.chip, w === week && styles.chipOn]}>
              <Text style={[styles.chipText, w === week && styles.chipTextOn]}>{t('tools.week.chip', { w })}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.weekFact}>
          <Text style={styles.weekFactLabel}>{t('tools.week.thisWeek')} · {t('tools.week.chip', { w: week })}</Text>
          <Text style={styles.weekFactText}>{t(`tools.week.w.${week}`)}</Text>
        </View>
        <Section icon="👶" title={t('tools.week.babyTitle')} lines={[t(`tools.week.stage.${stage.id}.baby1`), t(`tools.week.stage.${stage.id}.baby2`)]} />
        <Section icon="🤰" title={t('tools.week.bodyTitle')} lines={[t(`tools.week.stage.${stage.id}.body1`), t(`tools.week.stage.${stage.id}.body2`)]} />

        <View style={styles.todoCard}>
          <Text style={styles.cardTitle}>{t('tools.week.todoTitle')}</Text>
          {Array.from({ length: TODO_COUNT }, (_, i) => {
            // Yapılacaklar evreye (birkaç hafta) aittir: bir haftada işaretlenen, aynı evrenin diğer haftalarında da işaretli görünür.
            const key = `${stage.id}:${i}`;
            const legacy = Array.from({ length: stage.to - stage.from + 1 }, (_, k) => `${stage.from + k}:${i}`);
            const on = !!done[key] || legacy.some((k) => done[k]);
            return (
              <Pressable key={key} accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on} onPress={() => {
                  if (on) [key, ...legacy].filter((k) => done[k]).forEach(toggle);
                  else toggle(key);
                }} style={styles.todo}>
                <View style={[styles.box, on && styles.boxOn]}>{on && <Feather name="check" size={12} color={palette.white} />}</View>
                <Text style={styles.todoText}>{t(`tools.week.todo.${stage.id}.${i}`)}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.tip}>
          <Text style={styles.tipText}>💡 {t('tools.week.tip')}: {t(`tools.week.stage.${stage.id}.tip`)}</Text>
        </View>

        <View style={styles.row}>
          <Pressable accessibilityRole="button" onPress={() => setShare(true)} style={styles.shareBtn}>
            <Text style={styles.shareBtnText}>↗ {t('tools.week.share')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/months')} style={styles.monthsBtn}>
            <Text style={styles.monthsBtnText}>{t('tools.months.title')}</Text>
          </Pressable>
        </View>
        <Pressable accessibilityRole="link" onPress={() => router.push('/tools/collection')} style={styles.journey}>
          <Text style={styles.journeyText}>🍓 {t('tools.collection.title')} ›</Text>
        </Pressable>
        <Text style={styles.disclaimer}>⚕️ {t('tools.pregnancy.disclaimer')}</Text>
      </ScrollView>

      {/* FR4 paylaşım kartı + paylaş menüsü */}
      <Modal visible={share} animationType="fade" onRequestClose={() => setShare(false)}>
        <View style={styles.shareScreen}>
          <SafeAreaView style={styles.flex} edges={['top']}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => setShare(false)} style={styles.close} hitSlop={10}>
              <Feather name="x" size={20} color={palette.white} />
            </Pressable>
            <View style={styles.storyWrap}>
              <View ref={shot} collapsable={false}>
                <LinearGradient colors={['#8B5CF6', '#5B21B6']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={styles.story}>
                  <Text style={styles.storyKicker}>{t('tools.week.kicker', { w: week })}</Text>
                  <View style={styles.storyCircle}>
                    <FruitArt fruit={theme === 'fruit' ? card.fruit : undefined} emoji={item.emoji} size={110} />
                  </View>
                  <Text style={styles.storyTitle}>{cap(t('tools.week.storyTitle', { fruit: item.name }))} 💜</Text>
                  {!hideNumbers && (
                    <Text style={styles.storySub}>
                      ~{fmtCm(card.cm)} cm{isCurrent && info ? ` · ${t('tools.week.daysLeftShort', { n: info.daysLeft })}` : ''}
                    </Text>
                  )}
                  <View style={styles.brand}>
                    <Luna size={26} bg="transparent" />
                    <Text style={styles.brandText}>FemmeCare & Pair</Text>
                  </View>
                </LinearGradient>
              </View>
            </View>
          </SafeAreaView>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{t('tools.week.share')}</Text>
            <View style={styles.targets}>
              <Target emoji="📸" label="Instagram" onPress={shareImage} />
              <Target emoji="💬" label="WhatsApp" onPress={shareImage} />
              {features.partner && <Target emoji="💞" label={t('tools.week.toPartner')} onPress={() => { setShare(false); router.push('/partner'); }} />}
              <Target emoji="⬇️" label={t('tools.week.save')} onPress={save} />
            </View>
            <View style={styles.toggle}>
              <Text style={styles.toggleText}>{t('tools.week.hideNumbers')}</Text>
              <Switch value={hideNumbers} onValueChange={setHideNumbers} trackColor={{ true: palette.violet600 }} />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Target({ emoji, label, onPress }: { emoji: string; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.target}>
      <View style={styles.targetIcon}>
        <Text style={{ fontSize: 22 }}>{emoji}</Text>
      </View>
      <Text style={styles.targetText}>{label}</Text>
    </Pressable>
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
  weekFact: { backgroundColor: palette.violet50, borderRadius: 18, padding: 14, gap: 4 },
  weekFactLabel: { fontFamily: fonts.extrabold, fontSize: 12.5, color: palette.violet600 },
  weekFactText: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21, color: palette.ink800 },
  screen: { flex: 1, backgroundColor: palette.white },
  flex: { flex: 1 },
  body: { padding: 19, gap: 12, paddingBottom: 40 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  circle: { width: 76, height: 76, borderRadius: 38, backgroundColor: '#FDE8EC', alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 38 },
  kicker: { fontFamily: fonts.extrabold, fontSize: 12.5, letterSpacing: 0.4, color: '#6D28D9' },
  title: { fontFamily: fonts.extrabold, fontSize: 17, lineHeight: 22, color: palette.ink800, marginTop: 2 },
  sub: { fontFamily: fonts.medium, fontSize: 12.5, color: '#62687C', marginTop: 2 },
  badge: { alignSelf: 'flex-start', marginTop: 6, fontFamily: fonts.bold, fontSize: 12.5, color: '#6D28D9', backgroundColor: '#F1EAFE', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' },
  chlNote: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 17, color: '#6D28D9', backgroundColor: '#F3EEFD', borderRadius: 12, padding: 10, overflow: 'hidden' },
  compare: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  compareLabel: { fontFamily: fonts.semibold, fontSize: 12.5, color: '#62687C' },
  pill: { height: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: '#EEF0F4', justifyContent: 'center' },
  pillOn: { backgroundColor: '#E1566E' },
  pillText: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.ink700 },
  pillTextOn: { color: palette.white },
  chips: { flexDirection: 'row', gap: 6 },
  chip: { flex: 1, height: 36, borderRadius: 18, backgroundColor: '#EEF0F4', alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: '#7C3AED' },
  chipText: { fontFamily: fonts.extrabold, fontSize: 12.5, color: palette.ink600 },
  chipTextOn: { color: palette.white },
  card: { backgroundColor: '#F5F2FD', borderRadius: 14, padding: 13, gap: 6 },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.ink800 },
  cardLine: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 18, color: palette.ink700 },
  todoCard: { backgroundColor: palette.white, borderRadius: 18, padding: 15, gap: 10, borderWidth: 1, borderColor: '#EEF0F4' },
  todo: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 28 },
  box: { width: 16, height: 16, borderRadius: 4, borderWidth: 1.5, borderColor: '#62687C', alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: '#1E7BF2', borderColor: '#1E7BF2' },
  todoText: { flex: 1, fontFamily: fonts.semibold, fontSize: 12.5, color: palette.ink800 },
  tip: { backgroundColor: '#FFF6DC', borderRadius: 14, padding: 13 },
  tipText: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 18, color: '#7A5200' },
  row: { flexDirection: 'row', gap: 8 },
  shareBtn: { flex: 1, height: 45, borderRadius: 22, borderWidth: 1.5, borderColor: '#DDE0E8', alignItems: 'center', justifyContent: 'center' },
  shareBtnText: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.ink800 },
  monthsBtn: { flex: 1, height: 45, borderRadius: 22, backgroundColor: '#E1566E', alignItems: 'center', justifyContent: 'center' },
  monthsBtnText: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.white },
  journey: { alignSelf: 'center', paddingVertical: 6 },
  journeyText: { fontFamily: fonts.extrabold, fontSize: 12.5, color: '#6D28D9' },
  disclaimer: { fontFamily: fonts.medium, fontSize: 12.5, color: '#62687C', textAlign: 'center' },
  shareScreen: { flex: 1, backgroundColor: '#1B2033' },
  close: { alignSelf: 'flex-end', padding: 16 },
  storyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  story: { width: 252, height: 448, borderRadius: 26, paddingVertical: 26, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', gap: 14 },
  storyKicker: { fontFamily: fonts.extrabold, fontSize: 12.5, letterSpacing: 0.4, color: 'rgba(255,255,255,0.85)' },
  storyCircle: { width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  storyEmoji: { fontSize: 76 },
  storyTitle: { fontFamily: fonts.extrabold, fontSize: 21, color: palette.white, textAlign: 'center' },
  storySub: { fontFamily: fonts.medium, fontSize: 12.5, color: 'rgba(255,255,255,0.85)' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  brandText: { fontFamily: fonts.extrabold, fontSize: 12.5, color: palette.white },
  sheet: { backgroundColor: palette.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 19, paddingBottom: 36, gap: 14 },
  sheetTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.ink800 },
  targets: { flexDirection: 'row', gap: 14 },
  target: { alignItems: 'center', gap: 6 },
  targetIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#F4F5F8', alignItems: 'center', justifyContent: 'center' },
  targetText: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.ink600 },
  toggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggleText: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.ink800 },
});
