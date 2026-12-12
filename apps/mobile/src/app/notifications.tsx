import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { features } from '@/config/features';
import { ScreenHeader } from '@/components/ScreenHeader';
import { type InboxItem, useInbox, useMarkRead } from '@/features/notifications/inbox';
import { fonts, palette } from '@/theme/tokens';

const ALL_TABS = ['all', 'health', 'community', 'partner', 'news'] as const;
/** Partner kapalıyken partner sekmesi yok. */
const TABS = ALL_TABS.filter((x) => x !== 'partner' || features.partner);
type Tab = (typeof TABS)[number];
const TAB_TYPES: Record<Tab, InboxItem['type'][] | null> = {
  all: null,
  health: ['expert'],
  community: ['community', 'moderation'],
  partner: ['partner'],
  news: ['announcement'],
};
const ICON: Record<InboxItem['type'], { emoji: string; bg: string }> = {
  expert: { emoji: '🩺', bg: '#E8F1FD' },
  community: { emoji: '💬', bg: '#F3EEFD' },
  moderation: { emoji: '🛡️', bg: '#EEF0F4' },
  partner: { emoji: '💞', bg: '#FDE9EC' },
  announcement: { emoji: '📣', bg: '#FFF4DC' },
};

/** N6 Bildirim Merkezi: sekmeler, okunmamış vurgusu, dokununca ilgili ekran (NT10). */
export default function NotificationCenter() {
  const { t, i18n } = useTranslation();
  const inbox = useInbox();
  const mark = useMarkRead();
  const [tab, setTab] = useState<Tab>('all');
  const items = (inbox.data ?? []).filter((n) => !TAB_TYPES[tab] || TAB_TYPES[tab]!.includes(n.type));
  const unread = (inbox.data ?? []).some((n) => !n.read_at);
  const [now] = useState(() => new Date().getTime());
  // Hermes'te Intl.RelativeTimeFormat yok ("undefined cannot be used as a constructor"); metni kendimiz kuruyoruz.
  const ago = (iso: string) => {
    const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
    if (m < 1) return t('inbox.ago.now');
    if (m < 60) return t('inbox.ago.min', { n: m });
    if (m < 1440) return t('inbox.ago.hour', { n: Math.round(m / 60) });
    return t('inbox.ago.day', { n: Math.round(m / 1440) });
  };
  const open = (n: InboxItem) => {
    if (!n.read_at) mark.mutate([n.id]);
    if (n.deeplink) router.push(n.deeplink as never);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader
        title={t('inbox.title')}
        right={
          unread ? (
            <Pressable accessibilityRole="button" onPress={() => mark.mutate(undefined)} hitSlop={8}>
              <Text style={styles.readAll}>{t('inbox.readAll')}</Text>
            </Pressable>
          ) : undefined
        }
      />
      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map((k) => (
          <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} aria-selected={tab === k} onPress={() => setTab(k)} style={[styles.tab, tab === k && styles.tabOn]}>
            <Text style={[styles.tabText, tab === k && styles.tabTextOn]}>{t(`inbox.tab.${k}`)}</Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        data={items}
        keyExtractor={(n) => n.id}
        contentContainerStyle={styles.list}
        refreshing={inbox.isRefetching}
        onRefresh={() => inbox.refetch()}
        ListEmptyComponent={
          inbox.isLoading ? undefined : (
            <View style={styles.empty}>
              <Text style={{ fontSize: 34 }}>🔔</Text>
              <Text style={styles.emptyText}>{t('inbox.empty')}</Text>
            </View>
          )
        }
        renderItem={({ item: n }) => (
          <Pressable accessibilityRole="button" onPress={() => open(n)} style={[styles.card, !n.read_at && styles.cardNew]}>
            <View style={[styles.icon, { backgroundColor: ICON[n.type].bg }]}>
              <Text style={{ fontSize: 18 }}>{ICON[n.type].emoji}</Text>
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <View style={styles.rowBetween}>
                <Text style={styles.kicker}>{t(`inbox.type.${n.type}`)}</Text>
                {!n.read_at && <Text style={styles.newBadge}>{t('inbox.new')}</Text>}
              </View>
              <Text style={styles.title}>{n.title}</Text>
              <Text style={styles.body}>{n.body}</Text>
              <Text style={styles.time}>{ago(n.created_at)}</Text>
            </View>
          </Pressable>
        )}
        ListFooterComponent={
          <Pressable accessibilityRole="link" onPress={() => router.push('/settings/notifications')} style={styles.prefs}>
            <Feather name="sliders" size={14} color="#6D28D9" />
            <Text style={styles.prefsText}>{t('inbox.prefs')}</Text>
          </Pressable>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  readAll: { fontFamily: fonts.bold, fontSize: 12.5, color: '#6D28D9' },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 15, paddingBottom: 8 },
  tab: { height: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: '#EEF0F4', justifyContent: 'center' },
  tabOn: { backgroundColor: '#E1566E' },
  tabText: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.ink700 },
  tabTextOn: { color: palette.white },
  list: { padding: 15, gap: 10, paddingBottom: 40 },
  card: { flexDirection: 'row', gap: 12, backgroundColor: palette.white, borderRadius: 18, padding: 14 },
  cardNew: { borderWidth: 1, borderColor: '#E4D8FB' },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kicker: { fontFamily: fonts.extrabold, fontSize: 12.5, letterSpacing: 0.3, color: '#7C3AED' },
  newBadge: { fontFamily: fonts.extrabold, fontSize: 12, color: palette.white, backgroundColor: '#E1566E', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2, overflow: 'hidden' },
  title: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.ink800 },
  body: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 18, color: palette.ink700 },
  time: { fontFamily: fonts.medium, fontSize: 12.5, color: '#62687C' },
  empty: { alignItems: 'center', gap: 10, paddingTop: 60 },
  emptyText: { fontFamily: fonts.semibold, fontSize: 13.5, color: palette.ink600, textAlign: 'center', paddingHorizontal: 30 },
  prefs: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 16 },
  prefsText: { fontFamily: fonts.extrabold, fontSize: 13, color: '#6D28D9' },
});
