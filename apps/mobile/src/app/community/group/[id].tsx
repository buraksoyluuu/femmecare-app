import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { compactCount, markGroupSeen, useFeed, useGroupList, useGroupMembership } from '@/features/community/api';
import { PostCard } from '@/features/community/ui';
import { useIsAccount } from '@/features/platform/api';
import { openAccountGate } from '@/lib/gate';
import { fonts, palette } from '@/theme/tokens';

type Tab = 'posts' | 'about' | 'rules';

/** C5 grup detayı + CS9 hassas grup katılımı. */
export default function GroupDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const tr = i18n.language === 'tr';
  const account = useIsAccount();
  const list = useGroupList();
  const g = list.data?.find((x) => x.id === id);
  const feed = useFeed(id ?? null);
  const { join, leave, notify } = useGroupMembership();
  const [tab, setTab] = useState<Tab>('posts');
  const [menu, setMenu] = useState(false);
  const [sensitiveSheet, setSensitiveSheet] = useState(false);
  const member = g?.my_status === 'member';

  useEffect(() => {
    if (id && member) void markGroupSeen(id).then(() => list.refetch());
    // yalnızca açılışta
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, member]);

  if (!g) {
    return (
      <SafeAreaView style={styles.screen}>
        <ScreenHeader title={t('community.title')} />
        {list.isLoading ? <ActivityIndicator color={palette.violet600} style={{ marginTop: 40 }} /> : <Text style={styles.muted}>{t('community.notFound')}</Text>}
      </SafeAreaView>
    );
  }

  const onJoin = () => {
    if (!account) return openAccountGate('community');
    if (g.sensitive) return setSensitiveSheet(true);
    join.mutate(g.id);
  };
  const write = () => {
    if (!account) return openAccountGate('community');
    if (!member) return onJoin();
    router.push({ pathname: '/community/compose', params: { group: g.id } });
  };
  const posts = feed.data?.pages.flat() ?? [];
  const canRead = !g.sensitive || account;

  const header = (
    <View>
      <View style={styles.hero}>
        <Text style={{ fontSize: 40 }}>{g.emoji}</Text>
        <Text style={styles.title}>{tr ? g.title_tr : g.title_en}</Text>
        <Text style={styles.meta}>
          {g.member_count < 5 ? t('community.groups.metaNew') : t('community.groups.metaLong', { members: compactCount(g.member_count, i18n.language), active: g.active_count })}
        </Text>
        {!!(tr ? g.description_tr : g.description_en) && <Text style={styles.desc}>{tr ? g.description_tr : g.description_en}</Text>}
        <View style={styles.actions}>
          {member ? (
            <>
              <Pressable accessibilityRole="button" onPress={() => setMenu(true)} style={[styles.action, styles.actionDone]}>
                <Text style={styles.actionDoneText}>✓ {t('community.groups.joined')} ▾</Text>
              </Pressable>
              <Pressable accessibilityRole="switch" accessibilityState={{ checked: !!g.notify }} aria-checked={!!g.notify} onPress={() => notify.mutate({ group: g.id, on: !g.notify })} style={[styles.action, styles.actionDone]}>
                <Text style={styles.actionDoneText}>{g.notify ? `🔔 ${t('community.groups.notifyOn')}` : `🔕 ${t('community.groups.notifyOff')}`}</Text>
              </Pressable>
            </>
          ) : g.my_status === 'pending' ? (
            <View style={[styles.action, styles.actionDone]}>
              <Text style={styles.actionDoneText}>{t('community.groups.requested')}</Text>
            </View>
          ) : (
            <Pressable accessibilityRole="button" onPress={onJoin} style={styles.action} disabled={join.isPending}>
              <Text style={styles.actionText}>{t('community.groups.join')}</Text>
            </Pressable>
          )}
        </View>
      </View>
      <View style={styles.tabs}>
        {(['posts', 'about', 'rules'] as const).map((k) => (
          <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} aria-selected={tab === k} onPress={() => setTab(k)} style={[styles.tab, tab === k && styles.tabOn]}>
            <Text style={[styles.tabText, tab === k && styles.tabTextOn]}>{t(`community.groups.tab.${k}`)}</Text>
          </Pressable>
        ))}
      </View>
      {tab === 'posts' && (
        <>
          <View style={styles.pinned}>
            <Text style={styles.pinnedLabel}>📌 {t('community.groups.pinned')}</Text>
            <Text style={styles.pinnedText}>{t(g.sensitive ? 'community.groups.welcomeSensitive' : 'community.groups.welcome')}</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={write} style={styles.writeBox}>
            <Text style={{ fontSize: 18 }}>🌸</Text>
            <Text style={styles.writeText}>{t('community.groups.write')}</Text>
          </Pressable>
        </>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScreenHeader title={tr ? g.title_tr : g.title_en} />
      <FlatList
        data={tab === 'posts' && canRead ? posts : []}
        keyExtractor={(p) => p.id}
        ListHeaderComponent={header}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <PostCard post={item} />}
        onEndReached={() => feed.hasNextPage && !feed.isFetchingNextPage && feed.fetchNextPage()}
        ListEmptyComponent={
          tab === 'about' ? (
            <View style={styles.card}>
              <Text style={styles.cardText}>{tr ? g.description_tr : g.description_en}</Text>
              {g.sensitive && <Text style={styles.cardText}>{t('community.groups.sensitivePoints')}</Text>}
            </View>
          ) : tab === 'rules' ? (
            <Pressable accessibilityRole="link" onPress={() => router.push('/community/rules')} style={styles.card}>
              <Text style={styles.cardText}>{t('community.groups.rulesBody')}</Text>
              <Text style={styles.link}>{t('community.groups.rulesLink')} ›</Text>
            </Pressable>
          ) : !canRead ? (
            <Text style={styles.muted}>{t('community.groups.sensitiveGuest')}</Text>
          ) : feed.isLoading ? (
            <ActivityIndicator color={palette.violet600} style={{ marginTop: 20 }} />
          ) : (
            <Text style={styles.muted}>{t('community.empty')}</Text>
          )
        }
      />

      <Modal visible={menu} transparent animationType="fade" onRequestClose={() => setMenu(false)}>
        <Pressable style={styles.backdrop} onPress={() => setMenu(false)} />
        <View style={styles.sheet}>
          <Button
            kind="ghost"
            label={t('community.groups.leave')}
            onPress={() => {
              setMenu(false);
              leave.mutate(g.id);
            }}
          />
          <Button label={t('common.cancel')} onPress={() => setMenu(false)} />
        </View>
      </Modal>

      {/* CS9 hassas grup katılımı */}
      <Modal visible={sensitiveSheet} transparent animationType="slide" onRequestClose={() => setSensitiveSheet(false)}>
        <Pressable style={styles.backdrop} onPress={() => setSensitiveSheet(false)} />
        <View style={styles.sheet}>
          <Text style={{ fontSize: 34, textAlign: 'center' }}>{g.emoji}</Text>
          <Text style={styles.title}>{tr ? g.title_tr : g.title_en}</Text>
          <Text style={styles.desc}>{t('community.groups.sensitiveIntro')}</Text>
          <Text style={styles.cardText}>{t('community.groups.sensitivePoints')}</Text>
          <Button
            label={t('community.groups.joinSensitive')}
            loading={join.isPending}
            onPress={async () => {
              await join.mutateAsync(g.id).catch(() => undefined);
              setSensitiveSheet(false);
            }}
          />
          <Button kind="ghost" label={t('community.groups.readOnly')} onPress={() => setSensitiveSheet(false)} />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  list: { padding: 15, gap: 10, paddingBottom: 60 },
  hero: { alignItems: 'center', gap: 6, backgroundColor: palette.white, borderRadius: 20, padding: 18 },
  title: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.ink800, textAlign: 'center' },
  meta: { fontFamily: fonts.medium, fontSize: 11.5, color: palette.ink500, textAlign: 'center' },
  desc: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink700, textAlign: 'center', lineHeight: 18 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 6 },
  action: { backgroundColor: palette.rose500, paddingHorizontal: 18, paddingVertical: 9, borderRadius: 18 },
  actionText: { fontFamily: fonts.bold, fontSize: 12, color: palette.white },
  actionDone: { backgroundColor: palette.ink100 },
  actionDoneText: { fontFamily: fonts.bold, fontSize: 12, color: palette.ink700 },
  tabs: { flexDirection: 'row', marginTop: 12, marginBottom: 10, backgroundColor: palette.ink100, borderRadius: 12, padding: 3 },
  tab: { flex: 1, paddingVertical: 7, borderRadius: 10, alignItems: 'center' },
  tabOn: { backgroundColor: palette.white },
  tabText: { fontFamily: fonts.semibold, fontSize: 12, color: palette.ink600 },
  tabTextOn: { color: palette.ink800 },
  pinned: { backgroundColor: palette.violet50, borderRadius: 14, padding: 12, gap: 4, marginBottom: 10 },
  pinnedLabel: { fontFamily: fonts.bold, fontSize: 11, color: palette.violet600, letterSpacing: 0.5 },
  pinnedText: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink800 },
  writeBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: palette.white, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: palette.line, marginBottom: 4 },
  writeText: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink500 },
  card: { backgroundColor: palette.white, borderRadius: 14, padding: 14, gap: 8 },
  cardText: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink700, lineHeight: 19 },
  link: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.rose500 },
  muted: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500, textAlign: 'center', marginTop: 20 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: palette.white, padding: 20, gap: 10, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingBottom: 34 },
});
