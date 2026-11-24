import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { appleSignInAvailable, signInWithApple, signInWithGoogle, type SocialResult } from '@/lib/socialAuth';
import { colors, radius, spacing, typography } from '@/theme/tokens';

type Props = { mode: 'signup' | 'signin'; onDone: () => void };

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
    if (result.status === 'ok') onDone();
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
          cornerRadius={radius.pill}
          style={styles.apple}
          onPress={() => run(signInWithApple)}
        />
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: busy, busy }}
        disabled={busy}
        onPress={() => run(signInWithGoogle)}
        style={({ pressed }) => [styles.google, pressed && styles.pressed, busy && styles.disabled]}
      >
        <Text style={styles.googleG}>G</Text>
        <Text style={styles.googleLabel}>{t(mode === 'signup' ? 'auth.googleSignup' : 'auth.googleSignin')}</Text>
      </Pressable>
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
  apple: { height: 52, width: '100%' },
  google: {
    height: 52,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  googleG: { fontSize: 18, fontWeight: '700', color: '#4285F4' },
  googleLabel: { ...typography.body, fontWeight: '600', color: colors.text },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.5 },
  error: { ...typography.caption, color: colors.danger },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  line: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  or: { ...typography.caption, color: colors.textMuted },
});
