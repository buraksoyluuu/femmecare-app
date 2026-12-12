import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useProfile } from '@/features/cycle/api';
import { pregnancyInfo } from '@/features/tools/pregnancy';
import { useToolList, useToolMutations } from '@/features/tools/api';
import { fonts, palette } from '@/theme/tokens';

/** Bebek hareketi sayacı. ⚕️ "2 saatte 10 hareket" yaygın bir rehberdir; hekim önerisi önceliklidir. */
export default function Kicks() {
  const { t, i18n } = useTranslation();
  const list = useToolList('kick_sessions');
  const { insert, update, remove } = useToolMutations('kick_sessions');
  const active = list.data?.find((s) => !s.ended_at) ?? null;
  const lmp = useProfile().data?.pregnancy_lmp;
  const week = lmp ? pregnancyInfo(lmp, new Date()).week : null;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  // Dokunuşlar yerelde sayılır, sunucuya 800 ms gecikmeyle yazılır (hızlı dokunuş kaybolmaz).
  const [local, setLocal] = useState<{ id: string; n: number } | null>(null);
  const kicks = active ? (local?.id === active.id ? local.n : active.kicks) : 0;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tap = () => {
    if (!active) return;
    const n = kicks + 1;
    setLocal({ id: active.id, n });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => update.mutate({ id: active.id, kicks: n }), 800);
  };
  const elapsed = active ? Math.max(0, Math.floor((now - new Date(active.started_at).getTime()) / 1000)) : 0;
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('tools.kicks.title')} />
      <View style={styles.body}>
        {active ? (
          <>
            <Text style={styles.timer}>{mmss(elapsed)}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('tools.kicks.tap')}
              accessibilityHint={t('tools.kicks.count', { n: kicks })}
              style={styles.big}
              onPress={tap}
            >
              <Text style={styles.bigNum}>{kicks}</Text>
              <Text style={styles.bigLabel}>👣 {t('tools.kicks.tap')}</Text>
            </Pressable>
            {kicks >= 10 && <Text style={styles.good}>✓ {t('tools.kicks.goal', { time: mmss(elapsed) })}</Text>}
            {elapsed > 7200 && kicks < 10 && <Text style={styles.warn}>⚠️ {t('tools.kicks.lowWarn')}</Text>}
            <Button label={t('tools.kicks.stop')} kind="dark" onPress={() => {
                if (timer.current) clearTimeout(timer.current);
                // Hiç hareket sayılmadıysa oturum geçmişe yazılmaz (build 22: "0 · 0:04" kaydı).
                if (kicks === 0) remove.mutate(active.id);
                else update.mutate({ id: active.id, kicks, ended_at: new Date().toISOString() });
              }} />
          </>
        ) : (
          <>
            <Text style={styles.info}>{t('tools.kicks.info')}</Text>
            {/* ⚕️ Sayaç 28. haftada açılır (ana sayfa ve Doğum sekmesiyle aynı). Hareketler ~18–22. haftada hissedilmeye başlar. */}
            {week != null && week < 28 ? (
              <Text style={styles.early}>🔒 {t(week < 20 ? 'tools.kicks.lockedEarly' : 'tools.kicks.lockedMid', { week, n: 28 })}</Text>
            ) : (
              <Button label={t('tools.kicks.start')} onPress={() => insert.mutate({ started_at: new Date().toISOString(), kicks: 0 })} loading={insert.isPending} />
            )}
          </>
        )}
      </View>
      <FlatList
        data={list.data?.filter((s) => s.ended_at && s.kicks > 0) ?? []}
        keyExtractor={(s) => s.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={<Text style={styles.h}>{t('tools.history')}</Text>}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.rowText}>{new Date(item.started_at).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })}</Text>
            <Text style={styles.rowVal}>
              {item.kicks} · {mmss(Math.floor((new Date(item.ended_at!).getTime() - new Date(item.started_at).getTime()) / 1000))}
            </Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  early: { fontFamily: fonts.medium, fontSize: 14, color: palette.ink600, backgroundColor: '#EEF4FF', borderRadius: 12, padding: 10, textAlign: 'center' },
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 20, gap: 14, alignItems: 'stretch' },
  timer: { fontFamily: fonts.extrabold, fontSize: 28, color: palette.ink800, textAlign: 'center' },
  big: { alignSelf: 'center', width: 200, height: 200, borderRadius: 100, backgroundColor: palette.rose500, alignItems: 'center', justifyContent: 'center' },
  bigNum: { fontFamily: fonts.extrabold, fontSize: 56, color: palette.white },
  bigLabel: { fontFamily: fonts.bold, fontSize: 14.5, color: palette.white },
  good: { fontFamily: fonts.bold, fontSize: 14, color: '#1F9D6B', textAlign: 'center' },
  warn: { fontFamily: fonts.bold, fontSize: 14, color: palette.red600, textAlign: 'center' },
  info: { fontFamily: fonts.medium, fontSize: 14.5, lineHeight: 21, color: palette.ink700, textAlign: 'center' },
  list: { padding: 15, gap: 8 },
  h: { fontFamily: fonts.extrabold, fontSize: 14.5, color: palette.ink800, marginBottom: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: palette.white, borderRadius: 12, padding: 12 },
  rowText: { fontFamily: fonts.medium, fontSize: 13.5, color: palette.ink700 },
  rowVal: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.ink800 },
});
