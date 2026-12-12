import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, FlatList, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useProfile } from '@/features/cycle/api';
import { useIsPro } from '@/features/platform/api';
import { openPaywall } from '@/features/pro/paywall';
import { useToolList, useToolMutations } from '@/features/tools/api';
import { packDates } from '@/features/tools/poster';
import { fonts, palette } from '@/theme/tokens';
import type { Appointment } from '@/types/database';

const REMIND = [0, 60, 180, 1440];

/** Randevularım (NT randevu hatırlatması bu listeden planlanır). */
export default function Appointments() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';
  const list = useToolList('appointments', { ascending: true });
  const { remove, insert } = useToolMutations('appointments');
  const lmp = useProfile().data?.pregnancy_lmp ?? null;
  const pro = useIsPro();
  const suggested = lmp ? packDates(lmp, new Date()) : [];
  const addSuggested = async () => {
    if (!pro) return openPaywall('pregnancy');
    for (const a of suggested) await insert.mutateAsync({ starts_at: a.at.toISOString(), title: t(`tools.pack.${a.key}`), remind_min: 1440, note: t('tools.pack.note') });
  };
  const [edit, setEdit] = useState<Partial<Appointment> | null>(null);
  const now = new Date().toISOString();
  const upcoming = (list.data ?? []).filter((a) => a.starts_at >= now);
  const past = (list.data ?? []).filter((a) => a.starts_at < now).reverse();

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('tools.appointments.title')} right={<Text style={styles.add} onPress={() => setEdit({ starts_at: nextHour(), remind_min: 60 })}>＋</Text>} />
      <FlatList
        data={[...upcoming, ...past]}
        keyExtractor={(a) => a.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          suggested.length ? (
            <View style={styles.suggest}>
              <Text style={styles.suggestTitle}>{t('tools.appointments.suggestTitle')}</Text>
              {suggested.map((a) => (
                <View key={a.key} style={styles.suggestRow}>
                  <Text style={styles.suggestName}>{t(`tools.pack.${a.key}`)}</Text>
                  <Text style={styles.suggestDate}>~{a.at.toLocaleDateString(locale, { day: 'numeric', month: 'short' })}</Text>
                </View>
              ))}
              <Text style={styles.suggestNote}>{t('tools.pack.note')}</Text>
              <Button label={pro ? t('tools.pack.add') : `✨ ${t('tools.pack.add')}`} onPress={addSuggested} loading={insert.isPending} />
              <Text style={styles.suggestNote}>{t('tools.appointments.empty')}</Text>
            </View>
          ) : (
            <Text style={styles.empty}>{t('tools.appointments.empty')}</Text>
          )
        }
        ListHeaderComponent={
          (list.data ?? []).length > 0 ? (
            upcoming.length ? (
              <Text style={styles.sectionHead}>{t('tools.appointments.upcoming')}</Text>
            ) : (
              <Pressable accessibilityRole="button" onPress={() => setEdit({ starts_at: nextHour(), remind_min: 60 })} style={styles.noUpcoming}>
                <Text style={styles.sub}>{t('tools.appointments.noUpcoming')}</Text>
              </Pressable>
            )
          ) : undefined
        }
        renderItem={({ item }) => (
          <>
          {past.length > 0 && item.id === past[0].id && <Text style={styles.sectionHead}>{t('tools.appointments.past')}</Text>}
          <Pressable
            style={[styles.row, item.starts_at < now && { opacity: 0.55 }]}
            onPress={() => setEdit(item)}
            onLongPress={() =>
              Alert.alert(t('community.deleteTitle'), item.title, [
                { text: t('common.cancel'), style: 'cancel' },
                { text: t('community.delete'), style: 'destructive', onPress: () => remove.mutate(item.id) },
              ])
            }
          >
            <View style={styles.date}>
              <Text style={styles.day}>{new Date(item.starts_at).getDate()}</Text>
              <Text style={styles.mon}>{new Date(item.starts_at).toLocaleDateString(locale, { month: 'short' })}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.sub}>
                {new Date(item.starts_at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                {item.place ? ` · ${item.place}` : ''}
              </Text>
            </View>
          </Pressable>
          </>
        )}
      />
      {edit && <Editor initial={edit} onClose={() => setEdit(null)} />}
    </SafeAreaView>
  );
}

/** Yeni randevu varsayılanı: yarın 10:00 (gece açılınca 02:00 önerilmesin). */
function nextHour() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  return d.toISOString();
}

function Editor({ initial, onClose }: { initial: Partial<Appointment>; onClose: () => void }) {
  const { t } = useTranslation();
  const { insert, update } = useToolMutations('appointments');
  const [a, setA] = useState(initial);
  const [picker, setPicker] = useState<'date' | 'time' | null>(Platform.OS === 'ios' ? 'date' : null);
  const when = new Date(a.starts_at ?? nextHour());
  const save = () => {
    const row = { starts_at: when.toISOString(), title: (a.title ?? '').trim(), place: a.place?.trim() || null, note: a.note?.trim() || null, remind_min: a.remind_min ?? 60 };
    if (a.id) update.mutate({ id: a.id, ...row }, { onSuccess: onClose });
    else insert.mutate(row, { onSuccess: onClose });
  };
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.screen}>
        <View style={styles.form}>
          <Text style={styles.formTitle}>{a.id ? t('tools.appointments.edit') : t('tools.appointments.add')}</Text>
          <TextInput value={a.title ?? ''} onChangeText={(v) => setA({ ...a, title: v })} placeholder={t('tools.appointments.titlePh')} placeholderTextColor={palette.ink500} style={styles.input} maxLength={80} />
          <TextInput value={a.place ?? ''} onChangeText={(v) => setA({ ...a, place: v })} placeholder={t('tools.appointments.placePh')} placeholderTextColor={palette.ink500} style={styles.input} maxLength={120} />
          {Platform.OS === 'ios' ? (
            <DateTimePicker value={when} mode="datetime" display="inline" onChange={(_, d) => d && setA({ ...a, starts_at: d.toISOString() })} />
          ) : (
            <>
              <View style={styles.rowBtns}>
                <Button label={when.toLocaleDateString()} kind="light" onPress={() => setPicker('date')} />
                <Button label={when.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} kind="light" onPress={() => setPicker('time')} />
              </View>
              {picker && (
                <DateTimePicker
                  value={when}
                  mode={picker}
                  onChange={(_, d) => {
                    setPicker(null);
                    if (d) setA({ ...a, starts_at: d.toISOString() });
                  }}
                />
              )}
            </>
          )}
          <Text style={styles.label}>{t('tools.appointments.remind')}</Text>
          <View style={styles.rowBtns}>
            {REMIND.map((m) => (
              <Pressable key={m} onPress={() => setA({ ...a, remind_min: m })} style={[styles.chip, a.remind_min === m && styles.chipOn]} accessibilityRole="radio" accessibilityState={{ selected: a.remind_min === m }} aria-selected={a.remind_min === m}>
                <Text style={[styles.chipText, a.remind_min === m && { color: palette.white }]}>{t(`tools.appointments.r${m}`)}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput value={a.note ?? ''} onChangeText={(v) => setA({ ...a, note: v })} placeholder={t('tools.appointments.notePh')} placeholderTextColor={palette.ink500} style={[styles.input, { minHeight: 70 }]} multiline maxLength={500} />
          <Button label={t('common.save')} onPress={save} disabled={!(a.title ?? '').trim()} loading={insert.isPending || update.isPending} />
          <Button label={t('common.cancel')} kind="ghost" onPress={onClose} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  add: { fontFamily: fonts.extrabold, fontSize: 22, color: palette.rose500 },
  list: { padding: 15, gap: 8 },
  sectionHead: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.ink600, marginTop: 6 },
  noUpcoming: { backgroundColor: palette.violet50, borderRadius: 14, padding: 12 },
  empty: { fontFamily: fonts.medium, fontSize: 14.5, color: palette.ink500, textAlign: 'center', marginTop: 40 },
  suggest: { backgroundColor: '#fff', borderRadius: 18, padding: 16, gap: 10, marginTop: 8 },
  suggestTitle: { fontFamily: fonts.bold, fontSize: 15, color: palette.ink800 },
  suggestRow: { flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#EEE', paddingBottom: 8 },
  suggestName: { fontFamily: fonts.semibold, fontSize: 15, color: palette.ink800, flex: 1 },
  suggestDate: { fontFamily: fonts.medium, fontSize: 14.5, color: palette.ink500 },
  suggestNote: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink500, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: palette.white, borderRadius: 16, padding: 12 },
  date: { width: 48, alignItems: 'center', backgroundColor: palette.rose100, borderRadius: 12, paddingVertical: 6 },
  day: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.rose700 },
  mon: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.rose700 },
  title: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
  sub: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink500 },
  form: { padding: 20, gap: 12 },
  formTitle: { fontFamily: fonts.extrabold, fontSize: 17, color: palette.ink800 },
  input: { backgroundColor: palette.white, borderRadius: 14, padding: 12, fontFamily: fonts.medium, fontSize: 15, color: palette.ink800 },
  label: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.ink700 },
  rowBtns: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line },
  chipOn: { backgroundColor: palette.ink800, borderColor: palette.ink800 },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: palette.ink700 },
});
