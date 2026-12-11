import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/AppHeader';
import { OfflineBanner } from '@/components/OfflineBanner';
import { useFeed, useGroupList, useGroups } from '@/features/community/api';
import { DiscoverGroups, MyGroups } from '@/features/community/groups';
import { PostCard } from '@/features/community/ui';
import { AdSlot } from '@/features/ads/AdSlot';
import { useProfile } from '@/features/cycle/api';
import { pregnancyInfo } from '@/features/tools/pregnancy';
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
  const list = useGroupList();
  const [now] = useState(() => new Date());

  // C1/C6/C11: filtre çipleri yalnızca bu moda ait gruplar (genel gruplar Keşfet'te).
  const sorted = useMemo(
    () => (groups.data ?? []).filter((g) => g.modes.includes(mode) && g.modes.length <= 2).sort((a, b) => a.sort - b.sort),
    [groups.data, mode],
  );
  // C6 "Senin haftan": gebelik haftasına göre trimester grubu.
  const lmp = profile.data?.pregnancy_lmp;
  const pw = mode === 'pregnancy' && lmp ? pregnancyInfo(lmp, now) : null;
  const myTri = pw ? list.data?.find((g) => g.slug === `preg_t${pw.trimester}`) : undefined;
  const label = (id: string) => {
    const g = groups.data?.find((x) => x.id === id);
    return g ? `${g.emoji} ${tr ? g.title_tr : g.title_en}` : undefined;
  };
  // "Tümü" akışı kullanıcının moduna ait (ve genel) gruplarla sınırlı: perimenopozdaki kadına 3. trimester sorusu düşmez.
  const posts = (feed.data?.pages.flat() ?? []).filter((p) => {
    if (group) return true;
    const g = groups.data?.find((x) => x.id === p.group_id);
    return !g || g.modes.includes(mode);
  });

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <AppHeader />
      <OfflineBanner />
      <View style={styles.band}>
      <View style={styles.tabs} accessibilityRole="tablist">
        {(['feed', 'mine', 'discover'] as const).map((k) => (
          <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} aria-selected={tab === k} onPress={() => setTab(k)} style={[styles.tab, tab === k && styles.tabOn]}>
            <Text style={[styles.tabText, tab === k && styles.tabTextOn]}>{t(`community.tabs.${k}`)}</Text>
          </Pressable>
        ))}
      </View>
      {tab === 'feed' && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label={t('community.all')} on={!group} onPress={() => setGroup(null)} />
          {sorted.map((g) => (
            <Chip key={g.id} label={tr ? g.title_tr : g.title_en} on={group === g.id} onPress={() => setGroup(g.id)} />
          ))}
        </ScrollView>
      )}
      </View>
      {tab === 'mine' && <MyGroups onDiscover={() => setTab('discover')} />}
      {tab === 'discover' && <DiscoverGroups mode={mode} />}
      {tab === 'feed' && (
      <>
      <FlatList
        data={posts}
        keyExtractor={(p) => p.id}
        contentContainerStyle={styles.list}
        renderItem={({ item, index }) => (
          <>
            <PostCard post={item} groupLabel={group ? undefined : label(item.group_id)} />
            {/* Akışta 5. gönderiden sonra tek reklam alanı (günlük sınır ortak). */}
            {index === 4 && <AdSlot placement="community" />}
          </>
        )}
        onEndReached={() => feed.hasNextPage && !feed.isFetchingNextPage && feed.fetchNextPage()}
        onEndReachedThreshold={0.4}
        refreshControl={<RefreshControl refreshing={feed.isRefetching} onRefresh={() => void feed.refetch()} />}
        ListEmptyComponent={
          feed.isLoading ? (
            <FeedSkeleton />
          ) : (
            <Text style={styles.empty}>{feed.isError ? t('community.loadError') : t('community.empty')}</Text>
          )
        }
        ListFooterComponent={feed.isFetchingNextPage ? <ActivityIndicator color={palette.violet600} /> : undefined}
        ListHeaderComponent={
          <View style={{ gap: 10 }}>
            {pw && myTri && !group && (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/community/group/[id]', params: { id: myTri.id } })}
                style={styles.myWeek}
              >
                <Text style={{ fontSize: 18 }}>👶</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.myWeekKicker}>{t('community.myWeek')}</Text>
                  <Text style={styles.myWeekTitle} numberOfLines={1}>
                    {t('community.myWeekTitle', { w: pw.week, group: tr ? myTri.title_tr : myTri.title_en })}
                    {myTri.new_count > 0 ? ` · ${t('community.newPosts', { count: myTri.new_count })}` : ''}
                  </Text>
                </View>
                <Text style={styles.myWeekOpen}>{t('community.open')} →</Text>
              </Pressable>
            )}
            <Pressable accessibilityRole="link" onPress={() => router.push('/community/status')}>
              <Text style={styles.rulesHint}>🛡️ {t('community.shieldHint')}</Text>
            </Pressable>
          </View>
        }
      />
      </>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('community.compose')}
        style={styles.fab}
        onPress={() => router.push({ pathname: '/community/compose', params: group ? { group } : {} })}
      >
        <Feather name="plus" size={16} color={palette.white} />
        <Text style={styles.fabText}>{t('community.post')}</Text>
      </Pressable>
    </SafeAreaView>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: on }} aria-selected={on} onPress={onPress} style={[styles.chip, on && styles.chipOn]}>
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  band: { backgroundColor: palette.white, paddingTop: 12, paddingBottom: 12, gap: 10, borderBottomWidth: 1, borderBottomColor: '#F0F0F3' },
  tabs: { flexDirection: 'row', marginHorizontal: 15, backgroundColor: '#EBEDF3', borderRadius: 17, padding: 3 },
  tab: { flex: 1, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: palette.white, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  tabText: { fontFamily: fonts.bold, fontSize: 12.5, color: '#6B7287' },
  tabTextOn: { color: palette.ink800 },
  chips: { paddingHorizontal: 15, gap: 8 },
  chip: { height: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: '#EEF0F4', justifyContent: 'center' },
  chipOn: { backgroundColor: '#E1566E' },
  chipText: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.ink700 },
  chipTextOn: { color: palette.white },
  myWeek: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F3EEFD', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 11 },
  myWeekKicker: { fontFamily: fonts.extrabold, fontSize: 12, letterSpacing: 0.3, color: '#7C3AED' },
  myWeekTitle: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.ink800, marginTop: 1 },
  myWeekOpen: { fontFamily: fonts.extrabold, fontSize: 12.5, color: '#7C3AED' },
  list: { padding: 15, gap: 10, paddingBottom: 100 },
  empty: { fontFamily: fonts.medium, fontSize: 14, color: palette.ink500, textAlign: 'center', marginTop: 40 },
  rulesHint: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500 },
  fabText: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.white },
  fab: {
    position: 'absolute', right: 15, bottom: 16, height: 44, paddingHorizontal: 18, flexDirection: 'row', gap: 6, borderRadius: 22, backgroundColor: '#E1566E',
    alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 5,
  },
});

/** Akış yüklenirken boş alan + spinner yerine gönderi biçiminde iskelet. */
function FeedSkeleton() {
  return (
    <View accessibilityLabel="…" style={{ gap: 10, paddingTop: 6 }}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={sk.card}>
          <View style={sk.row}>
            <View style={sk.avatar} />
            <View style={[sk.line, { width: 120 }]} />
          </View>
          <View style={[sk.line, { width: '90%' }]} />
          <View style={[sk.line, { width: '70%' }]} />
        </View>
      ))}
    </View>
  );
}

const sk = StyleSheet.create({
  card: { backgroundColor: palette.white, borderRadius: 18, padding: 14, gap: 10, marginHorizontal: 15 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#EEEAF3' },
  line: { height: 12, borderRadius: 6, backgroundColor: '#EEEAF3' },
});
