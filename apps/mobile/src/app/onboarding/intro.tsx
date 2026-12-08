import { router } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { Luna } from '@/components/fc/Luna';
import { useOnboarding } from '@/features/onboarding/store';
import { fonts, palette, spacing } from '@/theme/tokens';

/** OB1 Tanışma — Luna kendini tanıtır; mevcut kullanıcı için giriş bağlantısı. */
export default function OB1() {
  const { t } = useTranslation();
  const visit = useOnboarding((s) => s.visit);
  useEffect(() => {
    visit('OB1');
  }, [visit]);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <Luna size={120} />
        <Text style={styles.title} accessibilityRole="header">
          {t('ob.ob1.title')}
        </Text>
        <Text style={styles.body}>{t('ob.ob1.body')}</Text>
      </View>
      <View style={styles.actions}>
        <Button label={t('ob.ob1.start')} onPress={() => router.push('/onboarding/OB3')} />
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push({ pathname: '/auth', params: { mode: 'signin', from: 'onboarding' } })}
        >
          <Text style={styles.link}>{t('ob.ob1.haveAccount')}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand, paddingHorizontal: 20, paddingBottom: spacing.xl },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
  title: { fontFamily: fonts.extrabold, fontSize: 22, color: palette.ink800, textAlign: 'center' },
  body: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 23, color: palette.ink600, textAlign: 'center' },
  actions: { gap: spacing.lg },
  link: { fontFamily: fonts.bold, fontSize: 15, color: palette.violet600, textAlign: 'center', paddingVertical: 12 },
});
