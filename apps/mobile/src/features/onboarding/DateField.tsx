import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, palette, radius } from '@/theme/tokens';

/** Tarih seçici: iOS'ta satır içi takvim, Android'de dokununca sistem diyaloğu. */
export function DateField({
  value,
  onChange,
  minimumDate,
  maximumDate,
  placeholder,
  testID,
  compact = false,
}: {
  value: Date | null;
  onChange: (d: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  placeholder: string;
  testID?: string;
  /** Dar diyaloglarda iOS satır içi takvim düzeni bozuluyor (ör. Kasım ayı kayması) → kompakt seçici. */
  compact?: boolean;
}) {
  const { i18n, t } = useTranslation();
  // iOS satır içi takvim değer yokken bugünü seçili GÖSTERİR (build 22): takvim ancak bir değer seçilince açılır.
  const [open, setOpen] = useState(Platform.OS === 'ios' && !!value);
  const label = value
    ? value.toLocaleDateString(i18n.language === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : placeholder;

  const handle = (e: DateTimePickerEvent, d?: Date) => {
    if (Platform.OS === 'android') setOpen(false);
    if (e.type === 'set' && d) onChange(d);
  };

  if (compact && Platform.OS === 'ios') {
    return (
      <View style={[styles.wrap, styles.compactRow]}>
        <Text style={[styles.text, { flex: 1 }]}>{placeholder}</Text>
        {/* Değer yokken sistem seçicisi bir tarih gösterip seçilmiş sanılıyordu: açıkça "Seç" düğmesi. */}
        {!value ? (
          <Pressable
            testID={testID}
            accessibilityRole="button"
            onPress={() => onChange(maximumDate && maximumDate < new Date() ? maximumDate : minimumDate && minimumDate > new Date() ? minimumDate : new Date())}
            style={styles.pick}
          >
            <Text style={styles.pickText}>{t('common.pickDate')}</Text>
          </Pressable>
        ) : (
        <DateTimePicker
          value={value ?? maximumDate ?? new Date()}
          mode="date"
          display="compact"
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          locale={i18n.language === 'tr' ? 'tr-TR' : 'en-GB'}
          accentColor={palette.violet600}
          onChange={handle}
        />
        )}
      </View>
    );
  }

  const now = new Date();
  const todayAllowed = (!maximumDate || maximumDate >= new Date(now.getFullYear(), now.getMonth(), now.getDate())) && (!minimumDate || minimumDate <= now);
  return (
    <View style={styles.wrap}>
      {Platform.OS === 'ios' && !value && (
        <View style={styles.hintRow}>
          {todayAllowed && (
            <Pressable accessibilityRole="button" testID={testID ? `${testID}-today` : undefined} onPress={() => onChange(new Date())} style={[styles.pick, styles.pickBig]}>
              <Text style={styles.pickText}>{t('common.today')}</Text>
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            testID={testID}
            onPress={() => {
              onChange(maximumDate && maximumDate < new Date() ? maximumDate : new Date());
              setOpen(true);
            }}
            style={[styles.pick, styles.pickBig]}
          >
            <Text style={styles.pickText}>📅 {t('common.pickOnCalendar')}</Text>
          </Pressable>
        </View>
      )}
      {Platform.OS === 'ios' && value && (
        <View style={styles.hintRow}>
          <Text style={styles.hint}>{t('common.selected')}: </Text>
          <Text style={styles.text}>{label}</Text>
        </View>
      )}
      {Platform.OS !== 'ios' && (
        <Pressable testID={testID} accessibilityRole="button" onPress={() => setOpen(true)} style={styles.field}>
          <Text style={[styles.text, !value && styles.placeholder]}>{label}</Text>
        </Pressable>
      )}
      {(open || (Platform.OS === 'ios' && !!value)) && (
        <DateTimePicker
          value={value ?? maximumDate ?? new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          locale={i18n.language === 'tr' ? 'tr-TR' : 'en-GB'}
          accentColor={palette.violet600}
          onChange={handle}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10 },
  hint: { fontFamily: fonts.semibold, fontSize: 13, color: palette.ink600 },
  pickBig: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  pick: { backgroundColor: palette.violet50, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 },
  pickText: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.violet600 },
  wrap: { backgroundColor: palette.white, borderRadius: radius.md, overflow: 'hidden' },
  field: { paddingHorizontal: 14, paddingVertical: 14 },
  compactRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  text: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink800 },
  placeholder: { color: palette.ink500, fontFamily: fonts.medium },
});
