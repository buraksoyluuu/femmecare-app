import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { showAdPrivacyOptions } from '@/features/ads/sdk';
import { setAnalyticsEnabled } from '@/features/analytics';
import { ANALYTICS_OFF_KEY } from '@/features/analytics/ScreenTracker';
import { profileStyles as styles, Row, Section } from '@/features/profile/ui';
import { palette } from '@/theme/tokens';

/** B-40: Profil'den ayrılan Yasal ve gizlilik — metinler, reklam gizliliği, analitik tercihi. */
export default function LegalSettingsScreen() {
  const { t } = useTranslation();
  const [analyticsOn, setAnalyticsOn] = useState(true);
  useEffect(() => {
    AsyncStorage.getItem(ANALYTICS_OFF_KEY)
      .then((v) => setAnalyticsOn(v !== '1'))
      .catch(() => undefined);
  }, []);
  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('profile.legalPrivacy')} />
      <ScrollView contentContainerStyle={styles.body}>
        <Section title={t('profile.legal')}>
          <Row label={t('profile.kvkk')} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'kvkk' } })} />
          <Row label={t('profile.health')} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'health' } })} />
          <Row label={t('legal.privacy')} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy' } })} />
          <Row label={t('legal.terms')} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terms' } })} />
          {Platform.OS !== 'web' && <Row label={t('legal.adPrivacy')} onPress={() => void showAdPrivacyOptions()} />}
          {Platform.OS !== 'web' && (
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>{t('legal.analytics')}</Text>
                <Text style={styles.hint}>{t('legal.analyticsHint')}</Text>
              </View>
              <Switch
                value={analyticsOn}
                onValueChange={(v) => {
                  setAnalyticsOn(v);
                  setAnalyticsEnabled(v);
                  AsyncStorage.setItem(ANALYTICS_OFF_KEY, v ? '0' : '1').catch(() => undefined);
                }}
                trackColor={{ true: palette.violet600, false: palette.ink200 }}
                thumbColor={palette.white}
                accessibilityLabel={t('legal.analytics')}
              />
            </View>
          )}
          <Text style={styles.sub}>{t('profile.medicalBody')}</Text>
        </Section>

      </ScrollView>
    </SafeAreaView>
  );
}
