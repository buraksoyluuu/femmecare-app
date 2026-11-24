import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { toISODate } from '@/features/onboarding/model';
import { isAnonymous } from '@/lib/auth';
import { useAuth } from '@/providers/AuthProvider';
import { colors, spacing, typography } from '@/theme/tokens';

/** Bugün — geçici yer tutucu. Gerçek ekran Figma akışından gelecek. */
export default function Today() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const guest = isAnonymous(session);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>{t('today.title')}</Text>
        <Text style={styles.body}>{guest ? t('today.guestBanner') : session?.user.email}</Text>
      </View>
      <Button label={t('log.title')} onPress={() => router.push({ pathname: '/log/[date]', params: { date: toISODate(new Date()) } })} />
      {guest && <Button label={t('auth.signupCta')} kind="soft" onPress={() => router.push('/auth')} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.xl, gap: spacing.sm },
  content: { flex: 1, gap: spacing.md },
  title: { ...typography.title, color: colors.text },
  body: { ...typography.body, color: colors.textMuted },
});
