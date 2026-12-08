import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/fc/Button';
import { useLog, useSaveLog } from '@/features/cycle/api';
import { useUpdateProfile } from '@/features/profile/api';
import { fonts, palette } from '@/theme/tokens';

/** Günlük kayıtta "test.pregnancy" değeri: 1 pozitif, 2 negatif, 3 emin değilim. */
export const TEST_RESULT = { positive: 1, negative: 2, unsure: 3 } as const;
type Result = keyof typeof TEST_RESULT;

/**
 * I3 gebelik testi sonucunu kaydet. Pozitif → gebelik moduna geçiş önerisi (LMP = son regl başlangıcı).
 * ⚕️ Metinler genel bilgilendirmedir.
 */
export function PregnancyTestSheet({ visible, onClose, date, lastPeriodStart }: { visible: boolean; onClose: () => void; date: string; lastPeriodStart: string | null }) {
  const { t } = useTranslation();
  const log = useLog(date);
  const save = useSaveLog();
  const update = useUpdateProfile();
  const [pick, setPick] = useState<Result | null>(null);

  const submit = async () => {
    if (!pick) return;
    const l = log.data;
    await save.mutateAsync({
      date,
      flow: l?.flow ?? null,
      entries: { ...(l?.entries ?? {}), 'test.pregnancy': TEST_RESULT[pick] },
      note: l?.note ?? null,
      bbt: l?.bbt ?? null,
      weight: l?.weight ?? null,
      water: l?.water ?? null,
      intermenstrual: l?.intermenstrual ?? false,
    });
    onClose();
    setPick(null);
    if (pick === 'positive' && lastPeriodStart) {
      Alert.alert(t('insight.test.positiveTitle'), t('insight.test.positiveBody'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('insight.test.switch'), onPress: () => update.mutate({ mode: 'pregnancy', pregnancy_lmp: lastPeriodStart }) },
      ]);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={t('common.close')} />
      <View style={styles.sheet}>
        <Text style={styles.title}>{t('insight.test.title')}</Text>
        <Text style={styles.sub}>{t('insight.test.sub')}</Text>
        {(['positive', 'negative', 'unsure'] as const).map((r) => (
          <Pressable key={r} accessibilityRole="radio" accessibilityState={{ selected: pick === r }} aria-selected={pick === r} onPress={() => setPick(r)} style={[styles.opt, pick === r && styles.optOn]}>
            <Text style={styles.optEmoji}>{r === 'positive' ? '➕' : r === 'negative' ? '➖' : '❔'}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.optTitle}>{t(`insight.test.${r}`)}</Text>
              <Text style={styles.optSub}>{t(`insight.test.${r}Sub`)}</Text>
            </View>
          </Pressable>
        ))}
        <Button label={t('common.save')} disabled={!pick} loading={save.isPending} onPress={submit} />
        <Text style={styles.note}>⚕️ {t('insight.test.note')}</Text>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: palette.white, padding: 20, gap: 10, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingBottom: 34 },
  title: { fontFamily: fonts.extrabold, fontSize: 17, color: palette.ink800 },
  sub: { fontFamily: fonts.medium, fontSize: 13.5, color: palette.ink500 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: 1.5, borderColor: palette.line },
  optOn: { borderColor: palette.rose500, backgroundColor: palette.rose100 },
  optEmoji: { fontSize: 20 },
  optTitle: { fontFamily: fonts.bold, fontSize: 15, color: palette.ink800 },
  optSub: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink600 },
  note: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500, textAlign: 'center' },
});
