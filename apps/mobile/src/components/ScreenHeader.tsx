import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, palette } from '@/theme/tokens';

export function ScreenHeader({ title, right, noBack }: { title: string; right?: ReactNode; noBack?: boolean }) {
  const { t } = useTranslation();
  return (
    <View style={styles.header}>
      {noBack ? (
        <View style={{ width: 22 }} />
      ) : (
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} hitSlop={12} onPress={() => router.back()} style={styles.back}>
          <Feather name="chevron-left" size={22} color={palette.ink700} />
        </Pressable>
      )}
      <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  back: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -11 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, backgroundColor: palette.white },
  title: { flex: 1, textAlign: 'center', fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
  right: { minWidth: 22, alignItems: 'flex-end' },
});
