import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { features } from '@/config/features';
import { ScreenHeader } from '@/components/ScreenHeader';
import { track } from '@/features/analytics';
import { CONTROLLER } from '@/features/legal/docs';
import { profileStyles as styles, Row, Section } from '@/features/profile/ui';
import { replayTour } from '@/features/tour/store';
import { fonts, palette } from '@/theme/tokens';

export const FAQ_KEYS = ['predict', 'irregular', 'privacy', 'partner', 'pregnancy', 'peri', 'luna', 'pro', 'delete'] as const;
/** Partner kapalıyken SSS'de partner sorusu gösterilmez. */
export const visibleFaqKeys = () => FAQ_KEYS.filter((k) => k !== 'partner' || features.partner);

/** B-53: Yardım & SSS + "İpuçlarını yeniden göster" + bize yaz. */
export default function HelpScreen() {
  const { t } = useTranslation();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('help.title')} />
      <ScrollView contentContainerStyle={styles.body}>
        <Section title={t('help.faq')}>
          {visibleFaqKeys().map((k) => {
            const on = open === k;
            return (
              <Pressable
                key={k}
                accessibilityRole="button"
                accessibilityState={{ expanded: on }}
                onPress={() => {
                  setOpen(on ? null : k);
                  if (!on) track('faq_open', { source: k });
                }}
                style={s.item}
              >
                <View style={s.qRow}>
                  <Text style={s.q}>{t(`help.q.${k}`)}</Text>
                  <Text style={s.chev}>{on ? '−' : '+'}</Text>
                </View>
                {on && <Text style={s.a}>{t(`help.a.${k}`)}</Text>}
              </Pressable>
            );
          })}
        </Section>
        <Section title={t('help.more')}>
          <Row
            label={`💡 ${t('help.replayTour')}`}
            onPress={async () => {
              await replayTour();
              router.replace('/(tabs)/today');
            }}
          />
          <Row label={`✉️ ${t('help.contact')}`} onPress={() => Linking.openURL(`mailto:${CONTROLLER.email}?subject=FemmeCare`)} />
        </Section>
        <Text style={s.note}>⚕️ {t('help.medical')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  item: { paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.line },
  qRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  q: { flex: 1, fontFamily: fonts.bold, fontSize: 15, color: palette.ink800 },
  chev: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.violet600 },
  a: { marginTop: 8, fontFamily: fonts.medium, fontSize: 14.5, lineHeight: 21, color: palette.ink700 },
  note: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: palette.ink500, paddingHorizontal: 20, marginTop: 4 },
});
