import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { supabase } from '@/lib/supabase';
import { colors } from '@/theme/tokens';

/** Doğrulama e-postasındaki bağlantı buraya döner: femmecare(-dev)://auth/callback#access_token=… */
function parseTokens(url: string) {
  const fragment = url.split('#')[1] ?? url.split('?')[1] ?? '';
  const params = new URLSearchParams(fragment);
  return {
    access_token: params.get('access_token'),
    refresh_token: params.get('refresh_token'),
  };
}

export default function AuthCallback() {
  const url = Linking.useLinkingURL();

  useEffect(() => {
    if (!url) return;
    const { access_token, refresh_token } = parseTokens(url);
    if (!access_token || !refresh_token) {
      router.replace('/auth');
      return;
    }
    supabase.auth
      .setSession({ access_token, refresh_token })
      .then(({ error }) => router.replace(error ? '/auth' : '/auth/set-password'));
  }, [url]);

  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
});
