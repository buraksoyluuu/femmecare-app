import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SocialButtons } from '@/components/auth/SocialButtons';
import { Button } from '@/components/fc/Button';
import { TextField } from '@/components/fc/TextField';
import { createAccount, signIn } from '@/lib/auth';
import { colors, spacing, typography } from '@/theme/tokens';

type Mode = 'signup' | 'signin';

/**
 * Hesap oluştur / Giriş yap — tek ekran, iki sekme.
 * Hesap oluşturma anonim kullanıcıyı yükseltir; veri aynı user_id'de kalır.
 * Apple ile giriş de aynı kurala uyar (bkz. lib/socialAuth.ts).
 */
export default function AuthScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ mode?: Mode; reason?: string }>();
  const [mode, setMode] = useState<Mode>(params.mode === 'signin' ? 'signin' : 'signup');
  const [email, setEmail] = useState('');
  const [password, setPasswordValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const emailValid = /^\S+@\S+\.\S+$/.test(email.trim());
  const canSubmit = emailValid && (mode === 'signup' || password.length >= 8);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      if (mode === 'signup') {
        const { error: err } = await createAccount(email.trim());
        if (err) throw err;
        setSentTo(email.trim());
      } else {
        const { error: err } = await signIn(email.trim(), password);
        if (err) throw err;
        router.replace('/');
      }
    } catch (e) {
      // Supabase hata kodları ayrı ayrı anlatılır: "e-postayı kontrol et" her durumda doğru değildi (ör. e-posta gönderim sınırı).
      const code = (e as { code?: string; status?: number } | null)?.code ?? '';
      const status = (e as { status?: number } | null)?.status;
      const msg = e instanceof Error ? e.message : '';
      if (code === 'over_email_send_rate_limit' || status === 429) setError(t('auth.rateLimited'));
      else if (code === 'email_exists' || code === 'user_already_exists') setError(t('auth.emailExists'));
      else if (msg.startsWith('Zaten kalıcı')) setError(t('auth.alreadySignedIn'));
      else setError(mode === 'signup' ? t('auth.signupError') : t('auth.signinError'));
    } finally {
      setBusy(false);
    }
  }

  if (sentTo) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.title}>{t('auth.checkEmailTitle')}</Text>
          <Text style={styles.body}>{t('auth.checkEmailBody', { email: sentTo })}</Text>
        </View>
        <Button label={t('auth.continueWithoutWaiting')} kind="soft" onPress={() => router.replace('/')} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.tabs} accessibilityRole="tablist">
          {(['signup', 'signin'] as const).map((m) => (
            <Pressable
              key={m}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === m }} aria-selected={mode === m}
              onPress={() => {
                setMode(m);
                setError(null);
              }}
              style={[styles.tab, mode === m && styles.tabActive]}
            >
              <Text style={[styles.tabLabel, mode === m && styles.tabLabelActive]}>
                {t(m === 'signup' ? 'auth.signupTab' : 'auth.signinTab')}
              </Text>
            </Pressable>
          ))}
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
        <View style={styles.form}>
          <SocialButtons mode={mode} onDone={() => router.replace('/')} />
          {params.reason ? <Text style={styles.body}>🔒 {t(`gate.${params.reason}`, { defaultValue: t('gate.default') })}</Text> : null}
          <Text style={styles.body}>{t(mode === 'signup' ? 'auth.signupHint' : 'auth.signinHint')}</Text>
          <TextField
            label={t('auth.email')}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
          />
          {mode === 'signin' && (
            <TextField
              label={t('auth.password')}
              value={password}
              onChangeText={setPasswordValue}
              secureTextEntry
              autoComplete="current-password"
              textContentType="password"
            />
          )}
          {error && <Text style={styles.error}>{error}</Text>}
        </View>

        <View style={styles.actions}>
          <Button
            label={t(mode === 'signup' ? 'auth.signupCta' : 'auth.signinCta')}
            onPress={submit}
            loading={busy}
            disabled={!canSubmit}
          />
          <Button label={t('auth.continueAsGuest')} kind="ghost" onPress={() => router.replace('/')} />
        </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.xl },
  center: { flex: 1, justifyContent: 'center', gap: spacing.md },
  tabs: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 999, padding: spacing.xs },
  tab: { flex: 1, paddingVertical: spacing.md, borderRadius: 999, alignItems: 'center' },
  tabActive: { backgroundColor: colors.background },
  tabLabel: { ...typography.body, color: colors.textMuted },
  tabLabelActive: { color: colors.text, fontWeight: '600' },
  scroll: { flexGrow: 1, gap: spacing.xl, paddingBottom: spacing.xl },
  form: { gap: spacing.lg, paddingTop: spacing.xl },
  title: { ...typography.title, color: colors.text },
  body: { ...typography.body, color: colors.textMuted },
  error: { ...typography.caption, color: colors.danger },
  actions: { gap: spacing.sm },
});
