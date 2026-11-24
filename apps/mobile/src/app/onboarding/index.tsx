import { router } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { Luna } from '@/components/fc/Luna';
import { useOnboarding } from '@/features/onboarding/store';
import { fonts, palette } from '@/theme/tokens';

/** OB0 Açılış — kişisel hoş geldin, ≤ 1,5 sn. */
export default function OB0() {
  const { t } = useTranslation();
  const visit = useOnboarding((s) => s.visit);

  useEffect(() => {
    visit('OB0');
    const id = setTimeout(() => router.replace('/onboarding/intro'), 1200);
    return () => clearTimeout(id);
  }, [visit]);

  return (
    <View style={styles.screen}>
      <Luna size={96} />
      <Text style={styles.title}>{t('ob.ob0.title')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, backgroundColor: palette.sand },
  title: { fontFamily: fonts.extrabold, fontSize: 22, color: palette.ink800 },
});
