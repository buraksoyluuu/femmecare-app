import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { toISODate } from '@/features/onboarding/model';
import { useUpdateProfile } from '@/features/profile/api';
import { supabase } from '@/lib/supabase';
import { fonts, palette } from '@/theme/tokens';

type Reason = 'birth' | 'ended' | 'mistake';
export const BIRTH_KEY = 'fc.pregnancy.birth';

/**
 * G3 gebelik takibini sonlandır (hassas akış) + G2 doğum sonrası geçiş.
 * Sebep sunucuya gönderilmez; doğum bilgisi yalnızca cihazda saklanır.
 * ⚕️⚖️ Metinler psikolog ve tıp ekibiyle son haline getirilmeli.
 */
export default function EndPregnancy() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const update = useUpdateProfile();
  const [reason, setReason] = useState<Reason | null>(null);
  const [keep, setKeep] = useState(true);
  const [birthDate, setBirthDate] = useState(toISODate(new Date()));
  const [baby, setBaby] = useState('');
  const [after, setAfter] = useState<'cycle' | 'pause'>('cycle');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const finish = async () => {
    if (!reason) return;
    setBusy(true);
    setErr(null);
    try {
      if (reason === 'birth') {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) throw new Error('date');
        await AsyncStorage.setItem(BIRTH_KEY, JSON.stringify({ date: birthDate, baby: baby.trim() || null }));
      }
      if (!keep) {
        const { data } = await supabase.auth.getSession();
        const uid = data.session?.user.id;
        if (uid) {
          for (const table of ['kick_sessions', 'contractions'] as const) {
            await supabase.from(table).delete().eq('user_id', uid);
          }
        }
        await AsyncStorage.removeItem(BIRTH_KEY);
      }
      await update.mutateAsync({ mode: 'cycle', ...(reason === 'birth' && after === 'pause' ? { notif_enabled: false } : {}) });
      void qc.invalidateQueries({ queryKey: ['tool'] });
      router.dismissAll();
      router.replace('/(tabs)/today');
    } catch {
      setErr(t('tools.end.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('tools.end.title')} />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={styles.h1}>{t('tools.end.heading')}</Text>
        <Text style={styles.sub}>{t('tools.end.sub')}</Text>
        {(['birth', 'ended', 'mistake'] as const).map((r) => (
          <Pressable key={r} accessibilityRole="radio" accessibilityState={{ selected: reason === r }} onPress={() => setReason(r)} style={[styles.option, reason === r && styles.optionOn]}>
            <Text style={styles.optionTitle}>{t(`tools.end.${r}`)}</Text>
            <Text style={styles.optionSub}>{t(`tools.end.${r}Sub`)}</Text>
          </Pressable>
        ))}

        {reason === 'birth' && (
          <View style={styles.card}>
            <Text style={styles.label}>{t('tools.end.birthDate')}</Text>
            <TextInput value={birthDate} onChangeText={setBirthDate} placeholder="2027-01-08" style={styles.input} keyboardType="numbers-and-punctuation" maxLength={10} />
            <Text style={styles.label}>{t('tools.end.babyName')}</Text>
            <TextInput value={baby} onChangeText={setBaby} placeholder={t('tools.end.babyPlaceholder')} style={styles.input} maxLength={30} />
            {(['cycle', 'pause'] as const).map((a) => (
              <Pressable key={a} accessibilityRole="radio" accessibilityState={{ selected: after === a }} onPress={() => setAfter(a)} style={[styles.option, after === a && styles.optionOn]}>
                <Text style={styles.optionTitle}>{t(`tools.end.after.${a}`)}</Text>
              </Pressable>
            ))}
            <Text style={styles.note}>⚕️ {t('tools.end.postpartumNote')}</Text>
          </View>
        )}

        {reason && (
          <>
            <Text style={styles.section}>{t('tools.end.dataTitle')}</Text>
            <Pressable accessibilityRole="radio" accessibilityState={{ selected: keep }} onPress={() => setKeep(true)} style={[styles.option, keep && styles.optionOn]}>
              <Text style={styles.optionTitle}>{t('tools.end.keep')}</Text>
            </Pressable>
            <Pressable accessibilityRole="radio" accessibilityState={{ selected: !keep }} onPress={() => setKeep(false)} style={[styles.option, !keep && styles.optionOn]}>
              <Text style={styles.optionTitle}>{t('tools.end.delete')}</Text>
            </Pressable>
          </>
        )}

        {reason === 'ended' && (
          <View style={styles.support}>
            <Text style={styles.optionTitle}>🤍 {t('tools.end.supportTitle')}</Text>
            <Text style={styles.optionSub}>{t('tools.end.supportBody')}</Text>
            <Pressable accessibilityRole="link" onPress={() => router.push('/(tabs)/community')}>
              <Text style={styles.link}>{t('tools.end.supportLink')} ›</Text>
            </Pressable>
          </View>
        )}

        {err && <Text style={styles.err}>{err}</Text>}
        <Button label={t('common.continue')} disabled={!reason} loading={busy} onPress={finish} />
        <Button kind="ghost" label={t('common.cancel')} onPress={() => router.back()} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 18, gap: 10, paddingBottom: 40 },
  h1: { fontFamily: fonts.extrabold, fontSize: 19, color: palette.ink800 },
  sub: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink600, marginBottom: 4 },
  option: { backgroundColor: palette.white, borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: palette.line, gap: 2 },
  optionOn: { borderColor: palette.rose500, backgroundColor: palette.rose100 },
  optionTitle: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.ink800 },
  optionSub: { fontFamily: fonts.medium, fontSize: 11.5, color: palette.ink600 },
  card: { backgroundColor: palette.white, borderRadius: 16, padding: 14, gap: 8 },
  label: { fontFamily: fonts.semibold, fontSize: 12, color: palette.ink600 },
  input: { borderWidth: 1, borderColor: palette.line, borderRadius: 12, padding: 12, fontFamily: fonts.medium, fontSize: 14, color: palette.ink800 },
  note: { fontFamily: fonts.medium, fontSize: 11, color: palette.ink500 },
  section: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.6, color: palette.ink500, marginTop: 8, textTransform: 'uppercase' },
  support: { backgroundColor: palette.violet50, borderRadius: 16, padding: 14, gap: 4 },
  link: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.violet600, marginTop: 4 },
  err: { fontFamily: fonts.semibold, fontSize: 12, color: palette.red600, textAlign: 'center' },
});
