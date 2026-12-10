import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/fc/Button';

import { appleSignInAvailable, signInWithApple, signInWithGoogle, type SocialResult } from '@/lib/socialAuth';
import { colors, radius, spacing, typography } from '@/theme/tokens';

type Props = { mode: 'signup' | 'signin'; onDone: (r: { linked: boolean }) => void };

/** Apple (yalnızca iOS) + Google (iOS ve Android). Hepsi aynı tek kullanıcı kuralına uyar. */
export function SocialButtons({ mode, onDone }: Props) {
  const { t } = useTranslation();
  const [appleReady, setAppleReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS === 'ios') appleSignInAvailable().then(setAppleReady).catch(() => setAppleReady(false));
  }, []);

  async function run(fn: () => Promise<SocialResult>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await fn();
    setBusy(false);
    if (result.status === 'ok') onDone({ linked: result.linked });
    else if (result.status === 'error') setError(t('auth.socialError'));
  }

  return (
    <View style={styles.wrap}>
      {appleReady && (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={
            mode === 'signup'
              ? AppleAuthentication.AppleAuthenticationButtonType.SIGN_UP
              : AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN
          }
          buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
          cornerRadius={radius.md}
          style={styles.apple}
          onPress={() => run(signInWithApple)}
        />
      )}
      <Button
        kind="light"
        label={t(mode === 'signup' ? 'auth.googleSignup' : 'auth.googleSignin')}
        loading={busy}
        onPress={() => run(signInWithGoogle)}
      />
      {/* B-26: Google ekranında altyapı alan adı görünür; kullanıcı önceden bilsin, oltalama sanmasın. */}
      {Platform.OS === 'web' && <Text style={styles.trust}>🔒 {t('auth.googleTrust')}</Text>}
      {error && <Text style={styles.error}>{error}</Text>}
      <View style={styles.dividerRow}>
        <View style={styles.line} />
        <Text style={styles.or}>{t('auth.or')}</Text>
        <View style={styles.line} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  apple: { height: 46, width: '100%' },
  error: { ...typography.caption, color: colors.danger },
  trust: { ...typography.caption, fontSize: 13, lineHeight: 18, color: colors.textSecondary, textAlign: 'center' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  line: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  or: { ...typography.caption, color: colors.textMuted },
});
