import { useTranslation } from 'react-i18next';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useSetting } from '@/features/platform/api';
import { fonts, palette } from '@/theme/tokens';

type Donation = { monthly_amount: number | null; currency: string; as_of: string | null; url: string | null };

/** Bağış ekranı (PO Kararı 3): sabit sayı yok; rakam ve tarih panelden gelir. */
export default function Donate() {
  const { t, i18n } = useTranslation();
  const d = useSetting<Donation>('donation').data;
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';
  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('donate.title')} />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.emoji}>💗</Text>
        <Text style={styles.title}>{t('donate.headline')}</Text>
        <Text style={styles.text}>{t('donate.body')}</Text>
        {d?.monthly_amount != null && (
          <View style={styles.card}>
            <Text style={styles.amount}>{new Intl.NumberFormat(locale, { style: 'currency', currency: d.currency || 'TRY', maximumFractionDigits: 0 }).format(d.monthly_amount)}</Text>
            <Text style={styles.text}>{t('donate.thisMonth')}</Text>
            {d.as_of && <Text style={styles.muted}>{t('donate.asOf', { date: new Date(d.as_of).toLocaleDateString(locale) })}</Text>}
          </View>
        )}
        {d?.url && <Button label={t('donate.learnMore')} kind="light" onPress={() => Linking.openURL(d.url!)} />}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 22, gap: 14, alignItems: 'center' },
  emoji: { fontSize: 48 },
  title: { fontFamily: fonts.extrabold, fontSize: 19, color: palette.ink800, textAlign: 'center' },
  text: { fontFamily: fonts.medium, fontSize: 14.5, lineHeight: 22, color: palette.ink600, textAlign: 'center' },
  card: { alignSelf: 'stretch', backgroundColor: palette.white, borderRadius: 20, padding: 20, alignItems: 'center', gap: 4 },
  amount: { fontFamily: fonts.extrabold, fontSize: 30, color: palette.rose700 },
  muted: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500 },
});
