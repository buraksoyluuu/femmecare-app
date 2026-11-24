import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { TextField } from '@/components/fc/TextField';
import { setPassword } from '@/lib/auth';
import { colors, spacing, typography } from '@/theme/tokens';

/** E-posta doğrulandıktan sonra hesaba şifre atanır; kullanıcı ve verisi aynı kalır. */
export default function SetPassword() {
  const { t } = useTranslation();
  const [password, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    const { error: err } = await setPassword(password);
    setBusy(false);
    if (err) setError(t('auth.setPasswordError'));
    else router.replace('/today');
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.form}>
        <Text style={styles.title}>{t('auth.setPasswordTitle')}</Text>
        <TextField
          label={t('auth.password')}
          value={password}
          onChangeText={setValue}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          error={password.length > 0 && password.length < 8 ? t('auth.passwordTooShort') : error}
        />
      </View>
      <Button label={t('common.continue')} onPress={submit} loading={busy} disabled={password.length < 8} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.xl },
  form: { flex: 1, gap: spacing.lg, justifyContent: 'center' },
  title: { ...typography.title, color: colors.text },
});
