import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/AppHeader';
import { useToolList } from '@/features/tools/api';
import { contractionStats, pregnancyInfo } from '@/features/tools/pregnancy';
import { fonts, palette } from '@/theme/tokens';
import { useProfile } from '@/features/cycle/api';

type To = '/tools/kicks' | '/tools/breathe' | '/tools/appointments' | '/tools/contractions';

/** 08 Gebelik · Sancı & Egzersiz sekmesi: Kegel kartı + acil sancı sayacı; altta tekme sayacı, nefes, randevular. ⚕️ */
export default function LaborTab() {
  const { t } = useTranslation();
  const contractions = useToolList('contractions', { limit: 60 });
  const kicks = useToolList('kick_sessions', { limit: 5 });
  const [now] = useState(() => Date.now());
  const s = contractionStats(contractions.data ?? [], now);
  const lastKick = kicks.data?.[0];
  const lmp = useProfile().data?.pregnancy_lmp;
  const week = lmp ? pregnancyInfo(lmp, new Date(now)).week : null;
  const preterm = week != null && week < 37 && s.count >= 4;
  // Haftaya duyarlı düzen: tekme sayacı 28. haftada açılır; acil sancı kartı 37. haftadan itibaren (ya da kayıt/uyarı varsa) en üstte.
  const kicksOpen = week == null || week >= 28;
  const urgentTop = (week != null && week >= 37) || s.count > 0 || s.frequent || preterm;
  const thirdTri = week == null || week >= 28;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <AppHeader />
      <ScrollView contentContainerStyle={styles.body}>
        {urgentTop && (
          <LinearGradient colors={['#EE5A74', '#D81B43']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.urgent}>
            <View style={styles.urgentHead}>
              <Text style={styles.urgentTitle}>{t('labor.urgentTitle')}</Text>
              <MaterialCommunityIcons name="timer-outline" size={18} color={palette.white} />
            </View>
            <Text style={styles.urgentSub}>{s.count > 0 ? t('labor.lastHour', { count: s.count }) : t('labor.urgentSub')}</Text>
            <Pressable accessibilityRole="button" onPress={() => router.push('/tools/contractions')} style={styles.urgentBtn}>
              <Text style={styles.urgentBtnText}>{t('labor.urgentOpen')}</Text>
            </Pressable>
          </LinearGradient>
        )}

        <View style={styles.kegel}>
          <View style={styles.kegelHead}>
            <View style={{ flex: 1 }}>
              <Text style={styles.kegelTitle}>{t('labor.kegelTitle')}</Text>
              <Text style={styles.kegelSub}>{t('labor.kegelSub')}</Text>
            </View>
            <View style={styles.kegelIcon}>
              <MaterialCommunityIcons name="human-handsdown" size={18} color="#7C3AED" />
            </View>
          </View>
          <View style={styles.kegelBox}>
            <Text style={styles.kegelClock}>00:00</Text>
            <Text style={styles.kegelReady}>{t('labor.kegelReady')}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/tools/kegel', params: { autostart: '1' } })}
              style={styles.kegelBtn}
            >
              <Text style={styles.kegelBtnText}>{t('labor.kegelStart')}</Text>
            </Pressable>
          </View>
        </View>


        {(s.frequent || preterm) && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/tools/contraction-summary')} style={styles.alert}>
            <Text style={styles.alertText}>⚠️ {preterm ? t('tools.contractions.preterm') : s.rule511 ? t('labor.rule511') : t('tools.contractions.warnTitle')}</Text>
            <Feather name="chevron-right" size={16} color="#A12A2A" />
          </Pressable>
        )}

        {!urgentTop && (
          <Card
            emoji="⏱️"
            title={t('tools.contractions.title')}
            sub={thirdTri ? t('labor.urgentSub') : t('labor.contractionsLater')}
            to="/tools/contractions"
            muted={!thirdTri}
          />
        )}
        <Card
          emoji={kicksOpen ? '👣' : '🔒'}
          title={t('tools.kicks.title')}
          sub={!kicksOpen ? t('labor.kicksLocked', { n: 28 }) : lastKick ? t('labor.lastKicks', { n: lastKick.kicks }) : t('tools.kicks.sub')}
          to="/tools/kicks"
          muted={!kicksOpen}
        />
        <Card emoji="🧘‍♀️" title={t('labor.breathTitle')} sub={t('labor.breathSub')} to="/tools/breathe" />
        <Card emoji="🗓️" title={t('tools.appointments.title')} sub={t('tools.appointments.sub')} to="/tools/appointments" />

        <View style={styles.info}>
          {/* ⚕️ Dönemine göre: ilk yarıda düşük/dış gebelik belirtileri, sonrasında 5-1-1 ve hareket azalması. */}
          <Text style={styles.infoTitle}>{t('labor.whenTitle')}</Text>
          <Text style={styles.infoText}>{t(week != null && week < 20 ? 'labor.whenBodyEarly' : week != null && week < 28 ? 'labor.whenBodyMid' : 'labor.whenBody')}</Text>
        </View>
        <Text style={styles.disclaimer}>⚕️ {t('labor.disclaimer')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Card({ emoji, title, sub, to, muted }: { emoji: string; title: string; sub: string; to: To; muted?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(to)} style={[styles.card, muted && { opacity: 0.6 }]}>
      <Text style={{ fontSize: 22 }}>{emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardSub}>{sub}</Text>
      </View>
      <Feather name="chevron-right" size={16} color="#8B91A6" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, paddingTop: 37, gap: 18, paddingBottom: 40 },
  kegel: { backgroundColor: palette.white, borderRadius: 24, padding: 20, gap: 16 },
  kegelHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  kegelTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.ink800 },
  kegelSub: { fontFamily: fonts.medium, fontSize: 12.5, color: '#62687C', marginTop: 4 },
  kegelIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#F1E8FE', alignItems: 'center', justifyContent: 'center' },
  kegelBox: { backgroundColor: '#F5F0FE', borderRadius: 20, paddingVertical: 24, alignItems: 'center', gap: 10 },
  kegelClock: { fontFamily: fonts.extrabold, fontSize: 30, letterSpacing: 2, color: '#3B0D6B', fontVariant: ['tabular-nums'] },
  kegelReady: { fontFamily: fonts.bold, fontSize: 12.5, color: '#7C3AED' },
  kegelBtn: { marginTop: 4, height: 44, paddingHorizontal: 28, borderRadius: 22, backgroundColor: '#7C3AED', alignItems: 'center', justifyContent: 'center', shadowColor: '#7C3AED', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  kegelBtnText: { fontFamily: fonts.extrabold, fontSize: 12.5, color: palette.white },
  urgent: { borderRadius: 24, padding: 20, gap: 12 },
  urgentHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  urgentTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.white },
  urgentSub: { fontFamily: fonts.medium, fontSize: 12.5, color: 'rgba(255,255,255,0.92)' },
  urgentBtn: { height: 44, borderRadius: 22, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  urgentBtnText: { fontFamily: fonts.extrabold, fontSize: 12.5, color: '#C2183B' },
  alert: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FDE2E2', borderRadius: 14, padding: 12 },
  alertText: { flex: 1, fontFamily: fonts.bold, fontSize: 13, color: '#A12A2A' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: palette.white, borderRadius: 18, padding: 14 },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.ink800 },
  cardSub: { fontFamily: fonts.medium, fontSize: 12.5, color: '#62687C', marginTop: 2 },
  info: { backgroundColor: palette.violet50, borderRadius: 16, padding: 14, gap: 4 },
  infoTitle: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.ink800 },
  infoText: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 18, color: palette.ink700 },
  disclaimer: { fontFamily: fonts.medium, fontSize: 12.5, color: '#62687C', textAlign: 'center' },
});
