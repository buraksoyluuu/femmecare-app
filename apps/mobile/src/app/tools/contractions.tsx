import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useToolList, useToolMutations } from '@/features/tools/api';
import { contractionStats } from '@/features/tools/pregnancy';
import { fonts, palette } from '@/theme/tokens';

/** Kasılma zamanlayıcı. ⚕️ 5-1-1 bilgilendirmesi; su gelmesi/kanama durumunda doğrudan hastane. */
export default function Contractions() {
  const { t, i18n } = useTranslation();
  const list = useToolList('contractions');
  const { insert, update, remove } = useToolMutations('contractions');
  const active = list.data?.find((c) => !c.ended_at) ?? null;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const stats = contractionStats(list.data ?? [], now);
  const sec = (s: number | null) => (s == null ? '—' : s >= 60 ? `${Math.floor(s / 60)} dk ${Math.round(s % 60)} sn` : `${Math.round(s)} sn`);
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';
  const done = (list.data ?? []).filter((c) => c.ended_at);

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('tools.contractions.title')} />
      <View style={styles.body}>
        <Pressable
          accessibilityRole="button"
          style={[styles.big, active && styles.bigOn]}
          onPress={() => (active ? update.mutate({ id: active.id, ended_at: new Date().toISOString() }) : insert.mutate({ started_at: new Date().toISOString() }))}
        >
          <Text style={styles.bigText}>{active ? t('tools.contractions.stop') : t('tools.contractions.start')}</Text>
          {active && <Text style={styles.bigSub}>{sec((now - new Date(active.started_at).getTime()) / 1000)}</Text>}
        </Pressable>
        <View style={styles.stats}>
          <Stat label={t('tools.contractions.lastHour')} value={String(stats.count)} />
          <Stat label={t('tools.contractions.avgDuration')} value={sec(stats.avgDurationSec)} />
          <Stat label={t('tools.contractions.avgInterval')} value={sec(stats.avgIntervalSec)} />
        </View>
        {stats.rule511 && (
          <View style={styles.alert}>
            <Text style={styles.alertText}>🏥 {t('tools.contractions.rule511')}</Text>
            <Button label={t('community.safety.call')} kind="light" onPress={() => Linking.openURL('tel:112')} />
          </View>
        )}
        <Text style={styles.note}>⚕️ {t('tools.contractions.note')}</Text>
      </View>
      <FlatList
        data={done}
        keyExtractor={(c) => c.id}
        contentContainerStyle={styles.list}
        renderItem={({ item, index }) => {
          const dur = (new Date(item.ended_at!).getTime() - new Date(item.started_at).getTime()) / 1000;
          const prev = done[index + 1];
          const gap = prev ? (new Date(item.started_at).getTime() - new Date(prev.started_at).getTime()) / 1000 : null;
          return (
            <Pressable style={styles.row} onLongPress={() => remove.mutate(item.id)} accessibilityHint={t('tools.longPressDelete')}>
              <Text style={styles.rowText}>{new Date(item.started_at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}</Text>
              <Text style={styles.rowVal}>{sec(dur)}</Text>
              <Text style={styles.rowText}>{gap ? `↔ ${sec(gap)}` : ''}</Text>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 20, gap: 14 },
  big: { alignSelf: 'center', width: 180, height: 180, borderRadius: 90, backgroundColor: palette.violet600, alignItems: 'center', justifyContent: 'center' },
  bigOn: { backgroundColor: palette.rose500 },
  bigText: { fontFamily: fonts.extrabold, fontSize: 16, color: palette.white, textAlign: 'center', paddingHorizontal: 20 },
  bigSub: { fontFamily: fonts.bold, fontSize: 14, color: palette.white, marginTop: 6 },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, backgroundColor: palette.white, borderRadius: 14, padding: 10, alignItems: 'center' },
  statValue: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.ink800 },
  statLabel: { fontFamily: fonts.medium, fontSize: 10, color: palette.ink500, textAlign: 'center' },
  alert: { backgroundColor: palette.rose100, borderRadius: 14, padding: 12, gap: 8 },
  alertText: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.red600 },
  note: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 16, color: palette.ink500 },
  list: { padding: 15, gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: palette.white, borderRadius: 12, padding: 12 },
  rowText: { fontFamily: fonts.medium, fontSize: 12, color: palette.ink600, minWidth: 70 },
  rowVal: { fontFamily: fonts.bold, fontSize: 12, color: palette.ink800 },
});
