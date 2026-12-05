import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DateField } from '@/features/onboarding/DateField';
import { addDays, PREGNANCY_DAYS, toISODate } from '@/features/onboarding/model';
import { useUpdateProfile } from '@/features/profile/api';
import { pregnancyInfo } from '@/features/tools/pregnancy';
import { fonts, palette } from '@/theme/tokens';

type By = 'lmp' | 'due';

/** G1 Gebelik modunu başlat (tarih girişi). ⚕️ Hesap Naegele kuralına dayanır (SAT + 280 gün); hekim tarihi önceliklidir. */
export default function StartPregnancy() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';
  const update = useUpdateProfile();
  const [today] = useState(() => new Date());
  const [by, setBy] = useState<By>('lmp');
  const [date, setDate] = useState<Date | null>(null);

  const lmp = date ? (by === 'lmp' ? date : addDays(date, -PREGNANCY_DAYS)) : null;
  const info = lmp ? pregnancyInfo(toISODate(lmp), today) : null;
  const valid = info != null && info.days >= 0 && info.week <= 42;
  const fmt = (d: Date) => d.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });

  const start = () => {
    if (!lmp || !valid) return;
    update.mutate({ mode: 'pregnancy', pregnancy_lmp: toISODate(lmp) }, { onSuccess: () => router.replace('/today') });
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.bar}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={() => router.back()} style={styles.back}>
          <Feather name="chevron-left" size={16} color={palette.ink800} />
        </Pressable>
        <Text style={styles.barTitle}>{t('today.modePregnancy')}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.h1}>{t('startPreg.title')}</Text>
        <Text style={styles.sub}>{t('startPreg.sub')}</Text>

        <View style={styles.segment} accessibilityRole="tablist">
          {(['lmp', 'due'] as By[]).map((k) => (
            <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: by === k }} aria-selected={by === k} onPress={() => { setBy(k); setDate(null); }} style={[styles.seg, by === k && styles.segOn]}>
              <Text style={[styles.segText, by === k && styles.segTextOn]}>{t(`startPreg.by.${k}`)}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>{t(by === 'lmp' ? 'startPreg.lmpLabel' : 'startPreg.dueLabel')}</Text>
          <DateField
            value={date}
            onChange={setDate}
            minimumDate={by === 'lmp' ? addDays(today, -300) : today}
            maximumDate={by === 'lmp' ? today : addDays(today, PREGNANCY_DAYS)}
            placeholder={t('startPreg.pick')}
          />
        </View>

        {info && valid && (
          <View style={styles.result}>
            <View style={styles.resultTop}>
              <Text style={styles.resultLabel}>{t('pregHome.due')}</Text>
              <Text style={styles.badge}>{t('startPreg.nowWeek', { w: info.week })}</Text>
            </View>
            <Text style={styles.resultDate}>{fmt(info.due)}</Text>
            <Text style={styles.resultSub}>{t('startPreg.left', { tri: info.trimester, n: info.daysLeft })}</Text>
          </View>
        )}
        {info && !valid && <Text style={styles.err}>{t('startPreg.invalid')}</Text>}

        {/* Gebelik modunda regl tahmini zaten gösterilmez; bu satır bilgilendirir (değiştirilemez). */}
        <View accessible accessibilityRole="checkbox" accessibilityState={{ checked: true, disabled: true }} aria-checked={true} aria-disabled={true} style={styles.check}>
          <View style={[styles.box, styles.boxOn]}><Feather name="check" size={11} color={palette.white} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.checkTitle}>{t('startPreg.pause')}</Text>
            <Text style={styles.checkSub}>{t('startPreg.pauseSub')}</Text>
          </View>
        </View>
        <Text style={styles.note}>{t('startPreg.note')}</Text>

        <Pressable accessibilityRole="button" disabled={!valid || update.isPending} onPress={start} style={[styles.cta, (!valid || update.isPending) && { opacity: 0.5 }]}>
          <Text style={styles.ctaText}>{t('startPreg.cta')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.ghost}>
          <Text style={styles.ghostText}>{t('common.cancel')}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F5F3F3' },
  bar: { height: 56, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, backgroundColor: palette.white, borderBottomWidth: 1, borderBottomColor: '#F0F0F3' },
  back: { width: 32, height: 32, borderRadius: 16, backgroundColor: palette.ink100, alignItems: 'center', justifyContent: 'center' },
  barTitle: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
  body: { padding: 15, paddingTop: 20, gap: 14 },
  h1: { fontFamily: fonts.extrabold, fontSize: 22, color: palette.ink800, paddingHorizontal: 9 },
  sub: { fontFamily: fonts.medium, fontSize: 11, color: '#62687C', paddingHorizontal: 9, marginTop: -8 },
  segment: { flexDirection: 'row', backgroundColor: palette.ink150, borderRadius: 20, padding: 4, height: 40, marginHorizontal: 9 },
  seg: { flex: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: palette.white },
  segText: { fontFamily: fonts.bold, fontSize: 12, color: '#6B7286' },
  segTextOn: { fontFamily: fonts.extrabold, color: palette.ink800 },
  card: { backgroundColor: palette.white, borderRadius: 20, padding: 16, gap: 8 },
  label: { fontFamily: fonts.extrabold, fontSize: 11, color: palette.ink800 },
  result: { backgroundColor: '#F5EEFC', borderWidth: 1, borderColor: '#E8D9F8', borderRadius: 20, padding: 16, gap: 6 },
  resultTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  resultLabel: { fontFamily: fonts.extrabold, fontSize: 11, color: '#6D28D9' },
  badge: { fontFamily: fonts.extrabold, fontSize: 11, color: '#6D28D9', backgroundColor: '#E5D3F8', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, overflow: 'hidden' },
  resultDate: { fontFamily: fonts.extrabold, fontSize: 22, color: '#3B1A5C' },
  resultSub: { fontFamily: fonts.semibold, fontSize: 11, color: '#6D28D9' },
  err: { fontFamily: fonts.semibold, fontSize: 11, color: palette.rose700, paddingHorizontal: 9 },
  check: { flexDirection: 'row', gap: 11, paddingHorizontal: 16, paddingTop: 6 },
  box: { width: 16, height: 16, borderRadius: 4, borderWidth: 1.5, borderColor: palette.ink300, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  boxOn: { backgroundColor: '#1A7AF7', borderColor: '#1A7AF7' },
  checkTitle: { fontFamily: fonts.extrabold, fontSize: 11, color: palette.ink800 },
  checkSub: { fontFamily: fonts.medium, fontSize: 11, color: '#62687C', marginTop: 2 },
  note: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 15, color: '#62687C', paddingHorizontal: 9 },
  cta: { height: 48, borderRadius: 14, backgroundColor: palette.rose500, alignItems: 'center', justifyContent: 'center', marginHorizontal: 9, marginTop: 10 },
  ctaText: { fontFamily: fonts.extrabold, fontSize: 12, color: palette.white },
  ghost: { height: 36, alignItems: 'center', justifyContent: 'center' },
  ghostText: { fontFamily: fonts.extrabold, fontSize: 12, color: palette.rose500 },
});
