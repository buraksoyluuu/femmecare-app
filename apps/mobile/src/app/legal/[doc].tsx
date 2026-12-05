import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { LEGAL_UPDATED, LEGAL_VERSION, legalDoc } from '@/features/legal/docs';
import { fonts, palette, spacing } from '@/theme/tokens';

/** ⚖️ KVKK aydınlatma, sağlık verisi açık rızası, Luna, gizlilik politikası ve kullanım koşulları. */
export default function LegalDoc() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'tr' ? 'tr' : 'en';
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const d = legalDoc(doc ?? 'kvkk', lang);
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title} accessibilityRole="header">
          {d?.title ?? t('legal.kvkkTitle')}
        </Text>
        <Text style={styles.meta}>{t('legal.updated', { date: LEGAL_UPDATED[lang], v: LEGAL_VERSION })}</Text>
        {d?.sections.map((s, i) => (
          <SectionView key={i} h={s.h} p={s.p} />
        ))}
      </ScrollView>
      <Button label={t('common.back')} kind="soft" onPress={() => router.back()} />
    </SafeAreaView>
  );
}

function SectionView({ h, p }: { h?: string; p: string[] }) {
  return (
    <>
      {h ? (
        <Text style={styles.h} accessibilityRole="header">
          {h}
        </Text>
      ) : null}
      {p.map((x, i) => (
        <Text key={i} style={styles.text}>
          {x}
        </Text>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.white, padding: 20 },
  body: { gap: spacing.sm, paddingBottom: 24 },
  title: { fontFamily: fonts.extrabold, fontSize: 20, color: palette.ink800 },
  meta: { fontFamily: fonts.medium, fontSize: 12, color: palette.ink500, marginBottom: 4 },
  h: { fontFamily: fonts.bold, fontSize: 15, color: palette.ink800, marginTop: 10 },
  text: { fontFamily: fonts.medium, fontSize: 13.5, lineHeight: 20, color: palette.ink600 },
});
