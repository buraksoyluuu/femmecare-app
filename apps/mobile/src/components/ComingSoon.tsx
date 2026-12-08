import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Luna } from '@/components/fc/Luna';
import { fonts, palette } from '@/theme/tokens';

export function ComingSoon({ title }: { title: string }) {
  const { t } = useTranslation();
  return (
    <SafeAreaView style={styles.screen}>
      <Luna size={72} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{t('tabs.soon')}</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: palette.sand },
  title: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.ink800 },
  body: { fontFamily: fonts.medium, fontSize: 14.5, color: palette.ink500 },
});
