import { useTranslation } from 'react-i18next';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, palette } from '@/theme/tokens';

/** Madde 17: sakin "Destek" kartı — zor duygular için; acil durumda 112. Tıbbi tavsiye değildir. */
export function SupportCard() {
  const { t } = useTranslation();
  return (
    <View style={s.card} accessibilityRole="summary">
      <Text style={s.title}>🤍 {t('support.title')}</Text>
      <Text style={s.body}>{t('support.body')}</Text>
      <Pressable accessibilityRole="button" onPress={() => Linking.openURL('tel:112')} style={s.btn}>
        <Text style={s.btnText}>📞 {t('support.call')}</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: '#EEF4FB', borderRadius: 18, padding: 16, gap: 8, marginTop: 16 },
  title: { fontFamily: fonts.extrabold, fontSize: 15.5, color: palette.ink800 },
  body: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: palette.ink800 },
  btn: { alignSelf: 'flex-start', backgroundColor: palette.white, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  btnText: { fontFamily: fonts.bold, fontSize: 14, color: '#2C5D9C' },
});
