import { useNetInfo } from '@react-native-community/netinfo';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { useOutbox } from '@/features/sync/outbox';
import { fonts, palette } from '@/theme/tokens';


/** Çevrimdışıyken ya da eşitlenmeyi bekleyen kayıt varken gösterilen ince bant. */
export function OfflineBanner() {
  const { t } = useTranslation();
  const net = useNetInfo();
  const pending = useOutbox((s) => Object.keys(s.logs).length);
  const offline = net.isConnected === false || net.isInternetReachable === false;
  if (!offline && !pending) return null;
  return (
    <View style={styles.bar} accessibilityLiveRegion="polite">
      <Text style={styles.text}>{offline ? t('common.offline') : t('common.pending', { n: pending })}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: palette.violet50, paddingVertical: 6, paddingHorizontal: 14 },
  text: { fontFamily: fonts.semibold, fontSize: 10.5, color: palette.violet600, textAlign: 'center' },
});
