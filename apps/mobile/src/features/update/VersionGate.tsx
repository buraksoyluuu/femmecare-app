import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Modal, Platform, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/fc/Button';
import { Luna } from '@/components/fc/Luna';
import { supabase } from '@/lib/supabase';
import { fonts, palette } from '@/theme/tokens';

import { updateState, type VersionPolicy } from './version';

type Cfg = { ios?: VersionPolicy; android?: VersionPolicy; message_tr?: string; message_en?: string };
const STORE = {
  ios: 'https://apps.apple.com/app/id6819404717',
  android: 'https://play.google.com/store/apps/details?id=app.femmecare.pair',
};

/**
 * Zorunlu / isteğe bağlı güncelleme. Eşikler sunucuda: app_settings.app_version = { ios: { min, latest }, android: { min, latest } }.
 * min altı → kapatılamayan ekran; latest altı → sürüm başına bir kez gösterilen, kapatılabilir pencere.
 */
export function VersionGate() {
  const { t, i18n } = useTranslation();
  const current = Constants.expoConfig?.version ?? null;
  const q = useQuery({
    queryKey: ['app_version'],
    staleTime: 0,
    queryFn: async (): Promise<Cfg | null> => {
      const { data } = await supabase.from('app_settings').select('value').eq('key', 'app_version').maybeSingle();
      return (data?.value as Cfg) ?? null;
    },
  });
  const os = Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : null;
  const policy = os ? q.data?.[os] : null;
  const state = updateState(current, policy);
  const url = policy?.store_url || (os ? STORE[os] : '');
  const [dismissed, setDismissed] = useState(true);
  const key = `fc.update.dismissed.${policy?.latest ?? ''}`;

  useEffect(() => {
    if (state !== 'optional') return;
    AsyncStorage.getItem(key)
      .then((v) => setDismissed(!!v))
      .catch(() => setDismissed(false));
  }, [state, key]);

  if (state === 'ok' || (state === 'optional' && dismissed)) return null;
  const required = state === 'required';
  const custom = i18n.language === 'tr' ? q.data?.message_tr : q.data?.message_en;

  return (
    <Modal visible transparent={!required} animationType="fade" onRequestClose={() => (required ? undefined : setDismissed(true))}>
      <View style={[styles.wrap, !required && styles.scrim]}>
        <View style={[styles.card, required && styles.full]} accessibilityViewIsModal>
          <Luna size={64} look="pro" />
          <Text style={styles.title} accessibilityRole="header">
            {t(required ? 'update.requiredTitle' : 'update.optionalTitle')}
          </Text>
          <Text style={styles.body}>{custom || t(required ? 'update.requiredBody' : 'update.optionalBody')}</Text>
          <Button label={t('update.cta')} onPress={() => Linking.openURL(url)} style={{ alignSelf: 'stretch' }} />
          {!required && (
            <Button
              kind="ghost"
              label={t('update.later')}
              onPress={() => {
                setDismissed(true);
                AsyncStorage.setItem(key, '1').catch(() => undefined);
              }}
              style={{ alignSelf: 'stretch' }}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: palette.sand },
  scrim: { backgroundColor: 'rgba(20,16,40,0.55)' },
  card: { backgroundColor: palette.white, borderRadius: 24, padding: 24, gap: 14, alignItems: 'center' },
  full: { backgroundColor: 'transparent' },
  title: { fontFamily: fonts.extrabold, fontSize: 20, color: palette.ink800, textAlign: 'center' },
  body: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: palette.ink700, textAlign: 'center' },
});
