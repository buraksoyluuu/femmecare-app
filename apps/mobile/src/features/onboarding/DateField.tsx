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
  const { i18n } = useTranslation();
  const [open, setOpen] = useState(Platform.OS === 'ios');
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
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      {Platform.OS !== 'ios' && (
        <Pressable testID={testID} accessibilityRole="button" onPress={() => setOpen(true)} style={styles.field}>
          <Text style={[styles.text, !value && styles.placeholder]}>{label}</Text>
        </Pressable>
      )}
      {open && (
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
  wrap: { backgroundColor: palette.white, borderRadius: radius.md, overflow: 'hidden' },
  field: { paddingHorizontal: 14, paddingVertical: 14 },
  compactRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  text: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink800 },
  placeholder: { color: palette.ink500, fontFamily: fonts.medium },
});
