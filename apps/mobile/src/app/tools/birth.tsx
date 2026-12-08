import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { useProfile } from '@/features/cycle/api';
import { DateField } from '@/features/onboarding/DateField';
import { addDays, parseISODate, PREGNANCY_DAYS, toISODate } from '@/features/onboarding/model';
import { useEndPregnancy } from '@/features/tools/endPregnancy';
import { RadioRow } from '@/features/tools/ui';
import { fonts, palette } from '@/theme/tokens';

/** G2 Doğum sonrası geçiş. Doğum bilgisi yalnızca cihazda saklanır. ⚕️ */
export default function Birth() {
  const { t } = useTranslation();
  const { keep } = useLocalSearchParams<{ keep?: string }>();
  const profile = useProfile();
  const end = useEndPregnancy();
  const [today] = useState(() => new Date());
  const lmp = profile.data?.pregnancy_lmp;
  const [date, setDate] = useState<Date | null>(() => {
    if (!lmp) return today;
    const due = addDays(parseISODate(lmp), PREGNANCY_DAYS);
    return due < today ? due : today;
  });
  const [baby, setBaby] = useState('');
  const [after, setAfter] = useState<'cycle' | 'none'>('cycle');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    if (!date) return;
    setBusy(true);
    setErr(null);
    try {
      await end({ keep: keep !== '0', birth: { date: toISODate(date), baby: baby.trim() || null }, notifOff: after === 'none' });
    } catch {
      setErr(t('tools.end.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('tools.birth.title')} />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <View style={styles.icon}>
          <MaterialCommunityIcons name="baby-face-outline" size={30} color="#D98A0B" />
        </View>
        <Text style={styles.h1}>{t('tools.birth.heading')}</Text>
        <Text style={styles.sub}>{t('tools.birth.sub')}</Text>

        <View style={styles.card}>
          <Text style={styles.label}>{t('tools.birth.date')}</Text>
          <DateField value={date} onChange={setDate} minimumDate={addDays(today, -120)} maximumDate={today} placeholder={t('startPreg.pick')} />
          <Text style={[styles.label, { marginTop: 8 }]}>{t('tools.end.babyName')}</Text>
          <TextInput value={baby} onChangeText={setBaby} placeholder={t('tools.end.babyPlaceholder')} placeholderTextColor="#A3A8B8" style={styles.input} maxLength={30} />
        </View>

        <View style={styles.card} accessibilityRole="radiogroup">
          <RadioRow title={t('tools.birth.backToCycle')} on={after === 'cycle'} onPress={() => setAfter('cycle')} />
          <RadioRow title={t('tools.birth.none')} on={after === 'none'} onPress={() => setAfter('none')} last />
          <Text style={styles.note}>⚕️ {t('tools.birth.note')}</Text>
        </View>

        {err && <Text style={styles.err}>{err}</Text>}
        <Pressable accessibilityRole="button" disabled={!date || busy} onPress={save} style={[styles.cta, (!date || busy) && { opacity: 0.5 }]}>
          <Text style={styles.ctaText}>{t('tools.birth.cta')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.ghost}>
          <Text style={styles.ghostText}>{t('tools.birth.notYet')}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F5F3F3' },
  body: { padding: 15, paddingTop: 24, gap: 16, paddingBottom: 40 },
  icon: { alignSelf: 'center', width: 80, height: 80, borderRadius: 40, backgroundColor: '#FBE7B5', alignItems: 'center', justifyContent: 'center' },
  h1: { fontFamily: fonts.extrabold, fontSize: 21, color: palette.ink800, textAlign: 'center' },
  sub: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 18, color: '#62687C', textAlign: 'center', marginTop: -8, paddingHorizontal: 40 },
  card: { backgroundColor: palette.white, borderRadius: 24, padding: 16, gap: 8 },
  label: { fontFamily: fonts.extrabold, fontSize: 12.5, color: palette.ink800 },
  input: { height: 42, borderRadius: 14, backgroundColor: '#F4F5F8', borderWidth: 1, borderColor: '#EEF0F4', paddingHorizontal: 14, fontFamily: fonts.semibold, fontSize: 13.5, color: palette.ink800 },
  note: { fontFamily: fonts.medium, fontSize: 12.5, color: '#62687C', marginTop: 4 },
  err: { fontFamily: fonts.semibold, fontSize: 13.5, color: palette.red600, textAlign: 'center' },
  cta: { height: 46, borderRadius: 16, backgroundColor: '#E1566E', alignItems: 'center', justifyContent: 'center', marginHorizontal: 9 },
  ctaText: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.white },
  ghost: { height: 32, alignItems: 'center', justifyContent: 'center' },
  ghostText: { fontFamily: fonts.extrabold, fontSize: 13.5, color: '#E1566E' },
});
