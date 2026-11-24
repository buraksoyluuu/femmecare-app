import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { appleSignInAvailable, signInWithApple, type SocialResult } from '@/lib/socialAuth';
import { colors, radius, spacing, typography } from '@/theme/tokens';

type Props = { mode: 'signup' | 'signin'; onDone: () => void };

/** Apple (iOS) — Google butonu kurulum tamamlanınca buraya eklenecek. */
export function SocialButtons({ mode, onDone }: Props) {
  const { t } = useTranslation();
  const [appleReady, setAppleReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS === 'ios') appleSignInAvailable().then(setAppleReady).catch(() => setAppleReady(false));
  }, []);

  function handle(result: SocialResult) {
    if (result.status === 'ok') onDone();
    else if (result.status === 'error') setError(t('auth.socialError'));
  }

  if (!appleReady) return null;

  return (
    <View style={styles.wrap}>
      <AppleAuthentication.AppleAuthenticationButton
        buttonType={
          mode === 'signup'
            ? AppleAuthentication.AppleAuthenticationButtonType.SIGN_UP
            : AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN
        }
        buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
        cornerRadius={radius.pill}
        style={styles.apple}
        onPress={async () => {
          setError(null);
          handle(await signInWithApple());
        }}
      />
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
  error: { ...typography.caption, color: colors.danger },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  line: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  or: { ...typography.caption, color: colors.textMuted },
});
