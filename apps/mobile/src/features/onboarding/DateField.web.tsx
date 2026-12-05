import { createElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { fonts, palette, radius } from '@/theme/tokens';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Web: yerel takvim (input type=date). Mobilde DateField.tsx kullanılır. */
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
  return (
    <View style={styles.wrap}>
      {createElement('input', {
        type: 'date',
        'data-testid': testID,
        'aria-label': placeholder,
        value: value ? iso(value) : '',
        min: minimumDate ? iso(minimumDate) : undefined,
        max: maximumDate ? iso(maximumDate) : undefined,
        onChange: (e: { target: { value: string } }) => {
          const [y, m, d] = e.target.value.split('-').map(Number);
          if (y && m && d) onChange(new Date(y, m - 1, d, 12));
        },
        style: { border: 'none', padding: 14, fontSize: 14, fontFamily: fonts.bold, color: palette.ink800, background: 'transparent', width: '100%' },
      })}
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { backgroundColor: palette.white, borderRadius: radius.md, overflow: 'hidden' } });
