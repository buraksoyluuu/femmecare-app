import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { features } from '@/config/features';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useProfile } from '@/features/cycle/api';
import { DAILY_CAP, NOTIF_TYPES, type NotifType } from '@/features/notifications/plan';
import { useUpdateProfile } from '@/features/profile/api';
import { fonts, palette } from '@/theme/tokens';

const GROUPS: { id: string; types: NotifType[] }[] = [
  { id: 'cycle', types: ['periodSoon', 'periodToday', 'late', 'pms', 'fertile', 'cycleReport'] },
  { id: 'pregnancy', types: ['pregnancyWeek'] },
  { id: 'peri', types: ['periCheckin'] },
  { id: 'streak', types: ['streak', 'exercise', 'tips'] },
];
/** Sunucu push türleri (NT8): kapatılınca push gitmez, Bildirim Merkezi'nde yine görünür. */
const REMOTE = (['expert', 'community', 'moderation', 'partner', 'announcement'] as const).filter((k) => k !== 'partner' || features.partner);

/** NT5 Profil › Bildirimler: tür bazlı aç/kapat + NT3 kilit ekranında içeriği gizle. */
export default function NotificationSettings() {
  const { t } = useTranslation();
  const profile = useProfile();
  const update = useUpdateProfile();
  const p = profile.data;
  const muted = new Set(p?.notif_muted ?? []);
  const mode = p?.mode ?? 'cycle';
  const visible = GROUPS.filter((g) =>
    g.id === 'streak' || (g.id === 'cycle' && (mode === 'cycle' || mode === 'ttc')) || (g.id === 'pregnancy' && mode === 'pregnancy') || (g.id === 'peri' && mode === 'perimenopause'),
  );

  const toggle = (k: NotifType, on: boolean) => {
    const next = new Set(muted);
    if (on) next.delete(k);
    else next.add(k);
    update.mutate({ notif_muted: [...next].filter((x) => (NOTIF_TYPES as readonly string[]).includes(x) || (REMOTE as readonly string[]).includes(x)) });
  };
  const toggleRemote = (k: string, on: boolean) => {
    const next = new Set(muted);
    if (on) next.delete(k);
    else next.add(k);
    update.mutate({ notif_muted: [...next] });
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('notifSettings.title')} />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.intro}>{t('notifSettings.intro')}</Text>
        {!p?.notif_enabled && <Text style={styles.note}>{t('notifSettings.off')}</Text>}
        {p?.notif_enabled &&
          visible.map((g) => (
            <View key={g.id} style={{ gap: 6 }}>
              <Text style={styles.section}>{t(`notifSettings.group.${g.id}`)}</Text>
              <View style={styles.card}>
                {g.types.map((k) => (
                  <Row key={k} title={t(`notifSettings.type.${k}.title`)} sub={t(`notifSettings.type.${k}.sub`)} value={!muted.has(k)} onChange={(v) => toggle(k, v)} />
                ))}
              </View>
            </View>
          ))}
        <Text style={styles.section}>{t('notifSettings.group.remote')}</Text>
        <View style={styles.card}>
          {REMOTE.map((k) => (
            <Row key={k} title={t(`notifSettings.remote.${k}.title`)} sub={t(`notifSettings.remote.${k}.sub`)} value={!muted.has(k)} onChange={(v) => toggleRemote(k, v)} />
          ))}
        </View>
        <Text style={styles.section}>{t('notifSettings.group.privacy')}</Text>
        <View style={styles.card}>
          <Row title={t('notifSettings.private.title')} sub={t('notifSettings.private.sub')} value={!!p?.notif_private} onChange={(v) => update.mutate({ notif_private: v })} />
        </View>
        <Text style={styles.note}>{t('notifSettings.cap', { n: DAILY_CAP })}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ title, sub, value, onChange }: { title: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      <Switch accessibilityLabel={title} value={value} onValueChange={onChange} trackColor={{ true: palette.rose500 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 10, paddingBottom: 40 },
  intro: { fontFamily: fonts.medium, fontSize: 14, color: palette.ink600 },
  section: { fontFamily: fonts.bold, fontSize: 12.5, letterSpacing: 0.6, color: palette.ink500, marginTop: 6, textTransform: 'uppercase' },
  card: { backgroundColor: palette.white, borderRadius: 16, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.line },
  rowTitle: { fontFamily: fonts.bold, fontSize: 14.5, color: palette.ink800 },
  rowSub: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink500, marginTop: 2 },
  note: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500, textAlign: 'center', marginTop: 6 },
});
