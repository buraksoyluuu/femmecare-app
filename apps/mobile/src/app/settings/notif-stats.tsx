import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { supabase } from '@/lib/supabase';
import { profileStyles as ps } from '@/features/profile/ui';
import { fonts, palette } from '@/theme/tokens';

type Row = { kind: string; variant: string; planned: number; opens: number; open_rate: number | null };

/** B-19: bildirim açılma panosu (yalnızca admin; diğerlerine boş döner). Profil'de sürüm satırına uzun bas. */
export default function NotifStatsScreen() {
  const { t } = useTranslation();
  const q = useQuery({
    queryKey: ['notif-ab-stats'],
    queryFn: async (): Promise<Row[]> => {
      const { data, error } = await supabase.rpc('notification_ab_stats' as never, { p_days: 30 } as never);
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });
  return (
    <SafeAreaView style={ps.screen}>
      <ScreenHeader title={t('notifStats.title')} />
      <ScrollView contentContainerStyle={ps.body}>
        <Text style={s.note}>{t('notifStats.note')}</Text>
        <View style={[s.row, s.head]}>
          {['kind', 'variant', 'planned', 'opens', 'rate'].map((h) => (
            <Text key={h} style={[s.cell, s.h]}>{t(`notifStats.col.${h}`)}</Text>
          ))}
        </View>
        {(q.data ?? []).map((r) => (
          <View key={`${r.kind}-${r.variant}`} style={s.row}>
            <Text style={s.cell} numberOfLines={1}>{r.kind}</Text>
            <Text style={s.cell}>{r.variant.toUpperCase()}</Text>
            <Text style={s.cell}>{r.planned}</Text>
            <Text style={s.cell}>{r.opens}</Text>
            <Text style={[s.cell, s.rate]}>{r.open_rate == null ? '—' : `%${r.open_rate}`}</Text>
          </View>
        ))}
        {q.data && q.data.length === 0 && <Text style={s.note}>{t('notifStats.empty')}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  note: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink500, lineHeight: 18 },
  row: { flexDirection: 'row', backgroundColor: palette.white, paddingVertical: 10, paddingHorizontal: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.line },
  head: { backgroundColor: palette.violet50, borderTopLeftRadius: 12, borderTopRightRadius: 12 },
  cell: { flex: 1, fontFamily: fonts.semibold, fontSize: 13, color: palette.ink800 },
  h: { fontFamily: fonts.extrabold, color: palette.violet600 },
  rate: { fontFamily: fonts.extrabold },
});
