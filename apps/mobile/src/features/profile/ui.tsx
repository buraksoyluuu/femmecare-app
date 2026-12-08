import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { shadow } from '@/features/cycle/components';
import { fonts, palette, radius } from '@/theme/tokens';

/** Profil ve alt sayfaları (Ayarlar, Yasal) için ortak bölüm/satır bileşenleri. */
export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <View style={profileStyles.section}>
      <Text style={profileStyles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      {hint ? <Text style={profileStyles.sub}>{hint}</Text> : null}
      {children}
    </View>
  );
}

export function Row({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={profileStyles.rowItem}>
      <Text style={[profileStyles.rowText, danger && profileStyles.danger]}>{label}</Text>
      <Text style={profileStyles.chev}>›</Text>
    </Pressable>
  );
}

export const profileStyles = StyleSheet.create({
  linkRow: { fontFamily: fonts.bold, fontSize: 14.5, color: palette.violet600, paddingVertical: 6 },
  screen: { flex: 1, backgroundColor: palette.sand },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.sand },
  body: { padding: 15, gap: 14, paddingBottom: 40 },
  flex: { flex: 1 },
  idCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: palette.white, borderRadius: 20, padding: 16, ...shadow },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: palette.rose500, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.extrabold, fontSize: 20, color: palette.white },
  name: { fontFamily: fonts.extrabold, fontSize: 17, color: palette.ink800 },
  sub: { fontFamily: fonts.medium, fontSize: 13.5, color: palette.ink600 },
  row2: { flexDirection: 'row', gap: 10 },
  pill: { flex: 1, height: 42, borderRadius: radius.md, borderWidth: 1.5, borderColor: palette.ink200, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.white },
  pillText: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.ink800 },
  pillPrimary: { backgroundColor: palette.rose500, borderColor: palette.rose500 },
  pillPrimaryText: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.white },
  section: { backgroundColor: palette.white, borderRadius: 20, padding: 14, gap: 10, ...shadow },
  sectionTitle: { fontFamily: fonts.extrabold, fontSize: 14.5, color: palette.ink800 },
  label: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.ink800 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  warn: { fontFamily: fonts.medium, fontSize: 13, color: palette.red600 },
  hint: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink600 },
  rowItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  rowText: { fontFamily: fonts.semibold, fontSize: 14.5, color: palette.ink800 },
  danger: { color: palette.red600 },
  chev: { fontFamily: fonts.bold, fontSize: 16, color: palette.ink500 },
  input: {
    alignSelf: 'stretch',
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.line,
    paddingHorizontal: 12,
    fontFamily: fonts.bold,
    fontSize: 15,
    color: palette.ink800,
  },
  version: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500, textAlign: 'center' },
});
