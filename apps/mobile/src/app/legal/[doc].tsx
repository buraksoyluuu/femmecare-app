import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { fonts, palette, spacing } from '@/theme/tokens';

/** ⚖️ Yer tutucu — hukuk onaylı KVKK aydınlatma ve açık rıza metinleri gelince buraya girer. */
export default function LegalDoc() {
  const { t } = useTranslation();
  const { doc } = useLocalSearchParams<{ doc: string }>();
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title}>{t(`legal.title.${doc}`, { defaultValue: t('legal.kvkkTitle') })}</Text>
        <Text style={styles.text}>{t('legal.pending')}</Text>
      </ScrollView>
      <Button label={t('common.back')} kind="soft" onPress={() => router.back()} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.white, padding: 20 },
  body: { gap: spacing.md },
  title: { fontFamily: fonts.extrabold, fontSize: 20, color: palette.ink800 },
  text: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 19, color: palette.ink600 },
});
