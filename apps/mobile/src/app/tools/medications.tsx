import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { track } from '@/features/analytics';
import { useToolList, useToolMutations } from '@/features/tools/api';
import { fonts, palette, radius } from '@/theme/tokens';
import type { Medication } from '@/types/database';

type Kind = Medication['kind'];
const KINDS: Kind[] = ['hrt', 'med', 'supplement'];
const KIND_EMOJI: Record<Kind, string> = { hrt: '🌗', med: '💊', supplement: '🌿' };
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Madde 8: Hormon tedavisi & ilaçlar ve takviyeler — ad, doz, saat; isteğe bağlı günlük hatırlatma.
 * ⚕️ Uygulama doz önermez; kullanıcının hekiminin önerdiğini kaydetmesi içindir.
 */
export default function MedicationsScreen() {
  const { t } = useTranslation();
  const list = useToolList('medications');
  const { insert, update, remove } = useToolMutations('medications');
  const [kind, setKind] = useState<Kind>('hrt');
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [time, setTime] = useState('');
  const [remind, setRemind] = useState(false);

  const timeOk = time === '' || TIME_RE.test(time);
  const canSave = name.trim().length > 0 && timeOk && (!remind || TIME_RE.test(time));

  const save = async () => {
    await insert.mutateAsync({ kind, name: name.trim(), dose: dose.trim() || null, time_of_day: time || null, remind: remind && !!time, active: true } as never);
    track('medication_added', { kind });
    setName('');
    setDose('');
    setTime('');
    setRemind(false);
  };

  const items = (list.data ?? []).filter((m) => m.active);

  return (
    <SafeAreaView style={s.screen}>
      <ScreenHeader title={t('meds.title')} />
      <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
        <Text style={s.note}>⚕️ {t('meds.note')}</Text>

        {items.map((m) => (
          <View key={m.id} style={s.card}>
            <Text style={s.emoji}>{KIND_EMOJI[m.kind]}</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.name}>{m.name}</Text>
              <Text style={s.sub}>
                {t(`meds.kind.${m.kind}`)}
                {m.dose ? ` · ${m.dose}` : ''}
                {m.time_of_day ? ` · ${m.time_of_day}` : ''}
              </Text>
            </View>
            {m.time_of_day ? (
              <Switch
                value={m.remind}
                onValueChange={(v) => update.mutate({ id: m.id, remind: v } as never)}
                trackColor={{ true: palette.violet600, false: palette.ink200 }}
                thumbColor={palette.white}
                accessibilityLabel={t('meds.remind')}
              />
            ) : null}
            <Pressable accessibilityRole="button" accessibilityLabel={t('meds.remove')} onPress={() => remove.mutate(m.id)} hitSlop={10}>
              <Text style={s.remove}>✕</Text>
            </Pressable>
          </View>
        ))}
        {list.data && items.length === 0 && <Text style={s.note}>{t('meds.empty')}</Text>}

        <View style={s.form}>
          <Text style={s.h}>{t('meds.add')}</Text>
          <View style={s.chips}>
            {KINDS.map((k) => (
              <Pressable key={k} accessibilityRole="radio" accessibilityState={{ selected: kind === k }} onPress={() => setKind(k)} style={[s.chip, kind === k && s.chipOn]}>
                <Text style={[s.chipText, kind === k && s.chipTextOn]}>
                  {KIND_EMOJI[k]} {t(`meds.kind.${k}`)}
                </Text>
              </Pressable>
            ))}
          </View>
          <TextInput value={name} onChangeText={setName} maxLength={80} placeholder={t('meds.name')} placeholderTextColor={palette.ink500} style={s.input} />
          <View style={s.row}>
            <TextInput value={dose} onChangeText={setDose} maxLength={40} placeholder={t('meds.dose')} placeholderTextColor={palette.ink500} style={[s.input, { flex: 1 }]} />
            <TextInput
              value={time}
              onChangeText={(v) => setTime(v.replace(/[^\d:]/g, '').slice(0, 5))}
              maxLength={5}
              keyboardType="numbers-and-punctuation"
              placeholder="08:30"
              placeholderTextColor={palette.ink500}
              style={[s.input, { width: 96 }, !timeOk && s.inputErr]}
              accessibilityLabel={t('meds.time')}
            />
          </View>
          <View style={s.row}>
            <Text style={[s.sub, { flex: 1 }]}>{t('meds.remind')}</Text>
            <Switch value={remind} onValueChange={setRemind} trackColor={{ true: palette.violet600, false: palette.ink200 }} thumbColor={palette.white} accessibilityLabel={t('meds.remind')} />
          </View>
          {remind && !TIME_RE.test(time) && <Text style={s.err}>{t('meds.needTime')}</Text>}
          <Button label={t('meds.save')} disabled={!canSave} loading={insert.isPending} onPress={save} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 16, gap: 12, paddingBottom: 40 },
  note: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: palette.ink700 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: palette.white, borderRadius: 18, padding: 14 },
  emoji: { fontSize: 24 },
  name: { fontFamily: fonts.extrabold, fontSize: 15.5, color: palette.ink800 },
  sub: { fontFamily: fonts.medium, fontSize: 13.5, color: palette.ink700 },
  remove: { fontFamily: fonts.extrabold, fontSize: 16, color: palette.ink500, paddingHorizontal: 4 },
  form: { backgroundColor: palette.white, borderRadius: 18, padding: 14, gap: 10 },
  h: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 12, minHeight: 40, borderRadius: 20, justifyContent: 'center', backgroundColor: palette.violet50 },
  chipOn: { backgroundColor: palette.violet600 },
  chipText: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.violet600 },
  chipTextOn: { color: palette.white },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { backgroundColor: palette.sand, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 11, fontFamily: fonts.semibold, fontSize: 15, color: palette.ink800 },
  inputErr: { borderWidth: 1.5, borderColor: '#C0392B' },
  err: { fontFamily: fonts.semibold, fontSize: 13, color: '#C0392B' },
});
