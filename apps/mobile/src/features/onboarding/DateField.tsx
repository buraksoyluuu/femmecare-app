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
}: {
  value: Date | null;
  onChange: (d: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  placeholder: string;
  testID?: string;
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
  text: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink800 },
  placeholder: { color: palette.ink500, fontFamily: fonts.medium },
});
