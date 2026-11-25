import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OfflineBanner } from '@/components/OfflineBanner';
import { useFeed, useGroups } from '@/features/community/api';
import { DiscoverGroups, MyGroups } from '@/features/community/groups';
import { PostCard } from '@/features/community/ui';
import { useProfile } from '@/features/cycle/api';
import { fonts, palette } from '@/theme/tokens';

/** Topluluk 2.0 (C1 akış · C12 Gruplarım · C4 Keşfet). Okuma herkese açık; yazma hesap + kural onayı ister. */
type Tab = 'feed' | 'mine' | 'discover';

export default function Community() {
  const { t, i18n } = useTranslation();
  const tr = i18n.language === 'tr';
  const profile = useProfile();
  const groups = useGroups();
  const [tab, setTab] = useState<Tab>('feed');
  const [group, setGroup] = useState<string | null>(null);
  const feed = useFeed(group);
  const mode = profile.data?.mode ?? 'cycle';

  // Kullanıcının moduna uyan gruplar önce.
  const sorted = useMemo(
    () => [...(groups.data ?? [])].sort((a, b) => Number(b.modes.includes(mode)) - Number(a.modes.includes(mode)) || a.sort - b.sort),
    [groups.data, mode],
  );
  const label = (id: string) => {
    const g = groups.data?.find((x) => x.id === id);
    return g ? `${g.emoji} ${tr ? g.title_tr : g.title_en}` : undefined;
  };
  const posts = feed.data?.pages.flat() ?? [];

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {t(mode === 'pregnancy' ? 'tabs.momsClub' : 'community.title')}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel={t('community.status')} hitSlop={10} onPress={() => router.push('/community/status')}>
          <Feather name="shield" size={18} color={palette.ink600} />
        </Pressable>
      </View>
      <OfflineBanner />
      <View style={styles.tabs} accessibilityRole="tablist">
        {(['feed', 'mine', 'discover'] as const).map((k) => (
          <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} onPress={() => setTab(k)} style={[styles.tab, tab === k && styles.tabOn]}>
            <Text style={[styles.tabText, tab === k && styles.tabTextOn]}>{t(`community.tabs.${k}`)}</Text>
          </Pressable>
        ))}
      </View>
      {tab === 'mine' && <MyGroups onDiscover={() => setTab('discover')} />}
      {tab === 'discover' && <DiscoverGroups mode={mode} />}
      {tab === 'feed' && (
      <>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label={t('community.all')} on={!group} onPress={() => setGroup(null)} />
          {sorted.map((g) => (
            <Chip key={g.id} label={`${g.emoji} ${tr ? g.title_tr : g.title_en}`} on={group === g.id} onPress={() => setGroup(g.id)} />
          ))}
        </ScrollView>
      </View>
      <FlatList
        data={posts}
        keyExtractor={(p) => p.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <PostCard post={item} groupLabel={group ? undefined : label(item.group_id)} />}
        onEndReached={() => feed.hasNextPage && !feed.isFetchingNextPage && feed.fetchNextPage()}
        onEndReachedThreshold={0.4}
        refreshControl={<RefreshControl refreshing={feed.isRefetching} onRefresh={() => void feed.refetch()} />}
        ListEmptyComponent={
          feed.isLoading ? (
            <ActivityIndicator color={palette.violet600} style={{ marginTop: 40 }} />
          ) : (
            <Text style={styles.empty}>{feed.isError ? t('community.loadError') : t('community.empty')}</Text>
          )
        }
        ListFooterComponent={feed.isFetchingNextPage ? <ActivityIndicator color={palette.violet600} /> : undefined}
        ListHeaderComponent={<Text style={styles.rulesHint}>🛡️ {t('community.shieldHint')}</Text>}
      />
      </>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('community.compose')}
        style={styles.fab}
        onPress={() => router.push({ pathname: '/community/compose', params: group ? { group } : {} })}
      >
        <Feather name="edit-3" size={20} color={palette.white} />
      </Pressable>
    </SafeAreaView>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={onPress} style={[styles.chip, on && styles.chipOn]}>
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  title: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.ink800 },
  tabs: { flexDirection: 'row', marginHorizontal: 15, marginBottom: 8, backgroundColor: palette.ink100, borderRadius: 12, padding: 3 },
  tab: { flex: 1, paddingVertical: 7, borderRadius: 10, alignItems: 'center' },
  tabOn: { backgroundColor: palette.white },
  tabText: { fontFamily: fonts.semibold, fontSize: 12, color: palette.ink600 },
  tabTextOn: { color: palette.ink800 },
  chips: { paddingHorizontal: 15, gap: 8, paddingBottom: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line },
  chipOn: { backgroundColor: palette.ink800, borderColor: palette.ink800 },
  chipText: { fontFamily: fonts.semibold, fontSize: 11.5, color: palette.ink700 },
  chipTextOn: { color: palette.white },
  list: { padding: 15, gap: 10, paddingBottom: 100 },
  empty: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500, textAlign: 'center', marginTop: 40 },
  rulesHint: { fontFamily: fonts.medium, fontSize: 11, color: palette.ink500 },
  fab: {
    position: 'absolute', right: 18, bottom: 22, width: 54, height: 54, borderRadius: 27, backgroundColor: palette.rose500,
    alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 5,
  },
});
