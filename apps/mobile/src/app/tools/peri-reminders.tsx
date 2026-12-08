import { useTranslation } from 'react-i18next';
import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { type PeriReminders, usePeriReminders } from '@/features/tools/periReminders';
import { fonts, palette } from '@/theme/tokens';
import { useToolList } from '@/features/tools/api';
import { periToday } from '@/features/tools/peri';
import { widgetAvailable } from '@/widgets/sync';

const ROWS: { k: keyof PeriReminders; emoji: string }[] = [
  { k: 'morning', emoji: '☀️' },
  { k: 'evening', emoji: '🌙' },
  { k: 'water', emoji: '💧' },
  { k: 'weekly', emoji: '📊' },
];

/** PM6 Günlük araçlar: hatırlatıcılar (yerel bildirim, misafirde de çalışır). */
export default function PeriReminderSettings() {
  const { t, i18n } = useTranslation();
  const r = usePeriReminders();
  const hasWidget = widgetAvailable();
  const events = useToolList('peri_events', { limit: 500 });
  const todayCount = periToday(events.data ?? [], new Date()).todayCount;
  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('tools.peri.rem.title')} />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.card}>
          {ROWS.map(({ k, emoji }) => (
            <View key={k} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{emoji} {t(`tools.peri.rem.${k}`)}</Text>
                <Text style={styles.rowSub}>{t(`tools.peri.rem.${k}Sub`)}</Text>
              </View>
              <Switch
                accessibilityLabel={t(`tools.peri.rem.${k}`)}
                value={r[k]}
                onValueChange={(v) => r.set(k, v)}
                trackColor={{ true: '#E1566E', false: '#D5D9E2' }}
                thumbColor={palette.white}
              />
            </View>
          ))}
        </View>
        <Text style={styles.note}>{t('tools.peri.rem.note')}</Text>

        <View style={styles.card}>
          <View style={styles.widgetHead}>
            <Text style={styles.rowTitle}>{t('tools.peri.rem.widgetTitle')}</Text>
            <Text style={styles.rowSub}>{hasWidget ? 'iOS 17+' : t('tools.peri.rem.widgetSoon')}</Text>
          </View>
          <Text style={styles.widgetSub}>{t('tools.peri.rem.widgetSub')}</Text>
          <LinearGradient colors={['#2C3358', '#151A2C']} style={styles.lock}>
            <Text style={styles.lockDate}>{new Date().toLocaleDateString(i18n.language === 'tr' ? 'tr-TR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
            <Text style={styles.lockTime}>{new Date().toLocaleTimeString(i18n.language === 'tr' ? 'tr-TR' : 'en-GB', { hour: '2-digit', minute: '2-digit' })}</Text>
            <View style={styles.lockRow}>
              <View style={styles.lockPill}>
                <Text style={styles.lockBig}>🔥 +1</Text>
                {!r.widgetIconOnly && <Text style={styles.lockSmall}>{t('periHome.widgetHot')}</Text>}
              </View>
              <View style={styles.lockPill}>
                <Text style={styles.lockBig}>{todayCount}</Text>
                <Text style={styles.lockSmall}>{t('periHome.widgetToday')}</Text>
              </View>
            </View>
          </LinearGradient>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{t('tools.peri.rem.iconOnly')}</Text>
              <Text style={styles.rowSub}>{t('tools.peri.rem.iconOnlySub')}</Text>
            </View>
            <Switch value={r.widgetIconOnly} onValueChange={(v) => r.set('widgetIconOnly', v)} trackColor={{ true: '#E1566E', false: '#D5D9E2' }} thumbColor={palette.white} />
          </View>
          {hasWidget && <Text style={styles.rowSub}>{t('tools.peri.rem.widgetHow')}</Text>}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 12, paddingBottom: 40 },
  card: { backgroundColor: palette.white, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rowTitle: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.ink800 },
  rowSub: { fontFamily: fonts.medium, fontSize: 12.5, color: '#62687C', marginTop: 3 },
  widgetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12 },
  widgetSub: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink700, marginTop: 6, marginBottom: 10 },
  lock: { borderRadius: 20, paddingVertical: 16, alignItems: 'center', gap: 6 },
  lockDate: { fontFamily: fonts.medium, fontSize: 12.5, color: '#D5D9E4' },
  lockTime: { fontFamily: fonts.extrabold, fontSize: 40, color: palette.white },
  lockRow: { flexDirection: 'row', gap: 8 },
  lockPill: { backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8, alignItems: 'center' },
  lockBig: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.white },
  lockSmall: { fontFamily: fonts.medium, fontSize: 12.5, color: '#D5D9E4' },
  note: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 17, color: '#62687C', paddingHorizontal: 6 },
});
