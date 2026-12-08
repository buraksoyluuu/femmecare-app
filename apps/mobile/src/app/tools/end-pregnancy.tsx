import { features } from '@/config/features';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { useGroupList } from '@/features/community/api';
import { useEndPregnancy } from '@/features/tools/endPregnancy';
import { RadioRow } from '@/features/tools/ui';
import { fonts, palette } from '@/theme/tokens';

type Reason = 'birth' | 'ended' | 'mistake';

/**
 * G3 Gebelik takibini sonlandır (hassas akış). "Doğum yaptım" → G2 doğum bilgisi.
 * ⚕️⚖️ Metinler psikolog ve tıp ekibiyle son haline getirilmeli.
 */
export default function EndPregnancy() {
  const { t } = useTranslation();
  const end = useEndPregnancy();
  const groups = useGroupList();
  const loss = groups.data?.find((g) => g.slug === 'loss');
  const [reason, setReason] = useState<Reason | null>(null);
  const [keep, setKeep] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const next = async () => {
    if (!reason) return;
    if (reason === 'birth') {
      router.push({ pathname: '/tools/birth', params: { keep: keep ? '1' : '0' } });
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      await end({ keep });
    } catch {
      setErr(t('tools.end.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('tools.end.title')} />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.h1}>{t('tools.end.heading')}</Text>
        <Text style={styles.sub}>{t('tools.end.sub')}</Text>

        <View style={styles.card} accessibilityRole="radiogroup">
          {(['birth', 'ended', 'mistake'] as const).map((r, i) => (
            <RadioRow key={r} title={t(`tools.end.${r}`)} sub={t(`tools.end.${r}Sub`)} on={reason === r} onPress={() => setReason(r)} last={i === 2} />
          ))}
        </View>

        <View style={styles.card} accessibilityRole="radiogroup">
          <Text style={styles.cardTitle}>{t('tools.end.dataTitle')}</Text>
          <RadioRow title={t('tools.end.keep')} on={keep} onPress={() => setKeep(true)} />
          <RadioRow title={t('tools.end.delete')} on={!keep} onPress={() => setKeep(false)} last />
        </View>

        {reason === 'ended' && (
          <View style={styles.support}>
            <View style={styles.heart}>
              <Feather name="heart" size={16} color="#7C3AED" />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.supportTitle}>{t('tools.end.supportTitle')}</Text>
              <Text style={styles.supportBody}>{t('tools.end.supportBody')}</Text>
              {(loss || features.expert) && (
              <Pressable
                accessibilityRole="link"
                onPress={() => (loss ? router.push({ pathname: '/community/group/[id]', params: { id: loss.id } }) : router.push('/expert'))}
                hitSlop={6}
              >
                <Text style={styles.link}>{t('tools.end.supportLink')} ›</Text>
              </Pressable>
              )}
            </View>
          </View>
        )}

        {err && <Text style={styles.err}>{err}</Text>}
        <Pressable accessibilityRole="button" disabled={!reason || busy} onPress={next} style={[styles.cta, (!reason || busy) && { opacity: 0.5 }]}>
          <Text style={styles.ctaText}>{t('common.continue')}</Text>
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
  body: { padding: 15, paddingTop: 22, gap: 16, paddingBottom: 40 },
  h1: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.ink800, paddingHorizontal: 9 },
  sub: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 18, color: '#62687C', paddingHorizontal: 9, marginTop: -8 },
  card: { backgroundColor: palette.white, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10 },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.ink800, marginTop: 6 },
  support: { flexDirection: 'row', gap: 13, backgroundColor: '#F3EEFD', borderRadius: 22, padding: 16 },
  heart: { width: 36, height: 36, borderRadius: 10, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  supportTitle: { fontFamily: fonts.extrabold, fontSize: 13, color: '#4C1D95' },
  supportBody: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 17, color: '#4C1D95' },
  link: { fontFamily: fonts.extrabold, fontSize: 12.5, color: '#7C3AED' },
  err: { fontFamily: fonts.semibold, fontSize: 13.5, color: palette.red600, textAlign: 'center' },
  cta: { height: 46, borderRadius: 16, backgroundColor: '#E1566E', alignItems: 'center', justifyContent: 'center', marginHorizontal: 9 },
  ctaText: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.white },
  ghost: { height: 32, alignItems: 'center', justifyContent: 'center' },
  ghostText: { fontFamily: fonts.extrabold, fontSize: 13.5, color: '#E1566E' },
});
