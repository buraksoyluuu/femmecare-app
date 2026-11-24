import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { useAuth } from '@/providers/AuthProvider';
import { colors, spacing, typography } from '@/theme/tokens';

/**
 * Geçici giriş ekranı. Onboarding 2.0 (OB0–OB12) geldiğinde yerini alacak.
 * Şu an: anonim oturumun açıldığını ve i18n'in çalıştığını doğrular.
 */
export default function Welcome() {
  const { t } = useTranslation();
  const { session, loading, error } = useAuth();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>{t('welcome.title')}</Text>
        <Text style={styles.subtitle}>{t('welcome.subtitle')}</Text>
        {loading && <ActivityIndicator color={colors.primary} />}
        {error && <Text style={styles.error}>{t('common.error')}</Text>}
        {__DEV__ && session && (
          <Text style={styles.debug}>
            user: {session.user.id.slice(0, 8)}… anon: {String(session.user.is_anonymous)}
          </Text>
        )}
      </View>
      <View style={styles.actions}>
        <Button label={t('welcome.start')} disabled={loading} onPress={() => router.replace('/today')} />
        <Button
          label={t('welcome.createAccount')}
          variant="secondary"
          disabled={loading}
          onPress={() => router.push({ pathname: '/auth', params: { mode: 'signup' } })}
        />
        <Button
          label={t('welcome.haveAccount')}
          variant="ghost"
          disabled={loading}
          onPress={() => router.push({ pathname: '/auth', params: { mode: 'signin' } })}
        />
        <Text style={styles.disclaimer}>{t('legal.medicalDisclaimer')}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.xl },
  content: { flex: 1, justifyContent: 'center', gap: spacing.md },
  title: { ...typography.title, color: colors.text },
  subtitle: { ...typography.body, color: colors.textMuted },
  error: { ...typography.body, color: colors.danger },
  debug: { ...typography.caption, color: colors.textMuted },
  actions: { gap: spacing.sm },
  disclaimer: { ...typography.caption, color: colors.textMuted, textAlign: 'center', marginTop: spacing.sm },
});
