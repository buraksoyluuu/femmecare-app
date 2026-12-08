import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/fc/Button';
import { compactCount, timeAgo, useActivity, useGroupList, useGroupMembership, useSuggestGroup } from '@/features/community/api';
import { useIsAccount } from '@/features/platform/api';
import { openAccountGate } from '@/lib/gate';
import { fonts, palette } from '@/theme/tokens';
import type { GroupListItem } from '@/types/database';

const openGroup = (id: string) => router.push({ pathname: '/community/group/[id]', params: { id } });

/** C4/C12 grup kartı. */
export function GroupCard({ g, right }: { g: GroupListItem; right?: React.ReactNode }) {
  const { t, i18n } = useTranslation();
  const tr = i18n.language === 'tr';
  return (
    <Pressable accessibilityRole="button" onPress={() => openGroup(g.id)} style={styles.card}>
      <View style={styles.emoji}>
        <Text style={{ fontSize: 20 }}>{g.emoji}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle} numberOfLines={1}>{tr ? g.title_tr : g.title_en}</Text>
        <Text style={styles.cardMeta}>
          {g.member_count < 5
            ? t(g.sensitive ? 'community.groups.metaNewSensitive' : 'community.groups.metaNew')
            : g.sensitive
              ? t('community.groups.metaSensitive', { members: compactCount(g.member_count, i18n.language) })
              : t('community.groups.meta', { members: compactCount(g.member_count, i18n.language), active: g.active_count })}
        </Text>
      </View>
      {right}
    </Pressable>
  );
}

function JoinPill({ g }: { g: GroupListItem }) {
  const { t } = useTranslation();
  const account = useIsAccount();
  const { join } = useGroupMembership();
  if (g.my_status === 'member') return <Text style={[styles.pill, styles.pillDone]}>✓ {t('community.groups.joined')}</Text>;
  if (g.my_status === 'pending') return <Text style={[styles.pill, styles.pillDone]}>{t('community.groups.requested')}</Text>;
  if (g.sensitive) return <Text style={styles.pill}>{t('community.groups.join')}</Text>; // CS9 sayfasında onaylanır
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={8}
      disabled={join.isPending}
      onPress={() => (account ? join.mutate(g.id) : openAccountGate('community'))}
    >
      <Text style={styles.pill}>{t('community.groups.join')}</Text>
    </Pressable>
  );
}

/** C4 Keşfet: arama, moduna uygun öneriler, onaylı (hassas) gruplar, grup öner. */
export function DiscoverGroups({ mode }: { mode: string }) {
  const { t, i18n } = useTranslation();
  const list = useGroupList();
  const [q, setQ] = useState('');
  const [suggest, setSuggest] = useState(false);
  const account = useIsAccount();

  const { recommended, others, sensitive } = useMemo(() => {
    const needle = q.trim().toLocaleLowerCase(i18n.language);
    const all = (list.data ?? []).filter((g) => !needle || `${g.title_tr} ${g.title_en} ${g.description_tr ?? ''}`.toLocaleLowerCase(i18n.language).includes(needle));
    const open = all.filter((g) => !g.sensitive);
    return {
      recommended: open.filter((g) => g.modes.includes(mode as never)),
      others: open.filter((g) => !g.modes.includes(mode as never)),
      sensitive: all.filter((g) => g.sensitive),
    };
  }, [list.data, q, mode, i18n.language]);

  return (
    <ScrollView contentContainerStyle={styles.list} refreshControl={<RefreshControl refreshing={list.isRefetching} onRefresh={() => void list.refetch()} />}>
      <View style={styles.search}>
        <Feather name="search" size={14} color={palette.ink500} />
        <TextInput value={q} onChangeText={setQ} placeholder={t('community.groups.search')} placeholderTextColor={palette.ink400} style={styles.searchInput} />
      </View>
      {list.isLoading && <ActivityIndicator color={palette.violet600} style={{ marginTop: 30 }} />}
      {list.isError && <Text style={styles.empty}>{t('community.loadError')}</Text>}
      <View style={styles.sectionRow}>
        <Text style={styles.section}>{t('community.groups.forYou')}</Text>
        <Pressable accessibilityRole="button" onPress={() => (account ? setSuggest(true) : openAccountGate('community'))}>
          <Text style={styles.link}>+ {t('community.groups.suggest')}</Text>
        </Pressable>
      </View>
      {recommended.map((g) => <GroupCard key={g.id} g={g} right={<JoinPill g={g} />} />)}
      {others.length > 0 && <Text style={styles.section}>{t('community.groups.more')}</Text>}
      {others.map((g) => <GroupCard key={g.id} g={g} right={<JoinPill g={g} />} />)}
      {sensitive.length > 0 && <Text style={styles.section}>{t('community.groups.approved')}</Text>}
      {sensitive.map((g) => <GroupCard key={g.id} g={g} right={<JoinPill g={g} />} />)}
      <SuggestSheet visible={suggest} onClose={() => setSuggest(false)} />
    </ScrollView>
  );
}

/** C12 Gruplarım: katılınan gruplar (okunmamış sayısıyla) + son etkinlik. */
export function MyGroups({ onDiscover }: { onDiscover: () => void }) {
  const { t } = useTranslation();
  const account = useIsAccount();
  const list = useGroupList();
  const activity = useActivity(account);
  const mine = (list.data ?? []).filter((g) => g.my_status);

  return (
    <ScrollView
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={list.isRefetching} onRefresh={() => { void list.refetch(); void activity.refetch(); }} />}
    >
      {list.isLoading && <ActivityIndicator color={palette.violet600} style={{ marginTop: 30 }} />}
      {!list.isLoading && mine.length === 0 && (
        <View style={styles.emptyBox}>
          <Text style={{ fontSize: 30 }}>🌸</Text>
          <Text style={styles.emptyTitle}>{t('community.groups.noneTitle')}</Text>
          <Text style={styles.empty}>{t('community.groups.noneBody')}</Text>
          <Button label={t('community.groups.discover')} onPress={onDiscover} />
        </View>
      )}
      {mine.map((g) => (
        <GroupCard
          key={g.id}
          g={g}
          right={
            g.my_status === 'pending' ? (
              <Text style={[styles.pill, styles.pillDone]}>{t('community.groups.requested')}</Text>
            ) : g.new_count > 0 ? (
              <Text style={[styles.pill, styles.pillNew]}>{t('community.groups.new', { count: g.new_count })}</Text>
            ) : (
              <Text style={[styles.pill, styles.pillDone]}>{t('community.groups.upToDate')}</Text>
            )
          }
        />
      ))}
      {account && (activity.data?.length ?? 0) > 0 && (
        <>
          <Text style={styles.section}>{t('community.groups.activity')}</Text>
          {activity.data!.map((a, i) => {
            const ago = timeAgo(a.at);
            return (
              <Pressable
                key={`${a.post_id}-${i}`}
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/community/post/[id]', params: { id: a.post_id } })}
                style={styles.activity}
              >
                <Text style={{ fontSize: 16 }}>{a.kind === 'reply' ? '💬' : '❤️'}</Text>
                <Text style={styles.activityText}>
                  {a.kind === 'reply'
                    ? t('community.groups.replied', { who: a.who ? `@${a.who}` : t('community.anonymous') })
                    : t('community.groups.liked', { count: a.count })}
                </Text>
                <Text style={styles.cardMeta}>{t(`community.ago.${ago.key}`, { n: ago.n })}</Text>
              </Pressable>
            );
          })}
        </>
      )}
    </ScrollView>
  );
}

function SuggestSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const m = useSuggestGroup();
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const close = () => {
    setTitle(''); setDesc(''); setMsg(null); m.reset(); onClose();
  };
  const send = async () => {
    const r = await m.mutateAsync({ title, description: desc }).catch(() => null);
    setMsg(r?.ok ? t('community.groups.suggestSent') : t(r?.code === 'rate' ? 'community.gate.rate' : 'community.error'));
  };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel={t('common.close')} />
      <View style={styles.sheet}>
        <Text style={styles.emptyTitle}>{t('community.groups.suggestTitle')}</Text>
        <Text style={styles.empty}>{t('community.groups.suggestBody')}</Text>
        {msg ? (
          <>
            <Text style={styles.sheetMsg}>{msg}</Text>
            <Button label={t('common.done')} onPress={close} />
          </>
        ) : (
          <>
            <TextInput value={title} onChangeText={setTitle} maxLength={60} placeholder={t('community.groups.suggestName')} placeholderTextColor={palette.ink400} style={styles.input} />
            <TextInput value={desc} onChangeText={setDesc} maxLength={300} multiline placeholder={t('community.groups.suggestDesc')} placeholderTextColor={palette.ink400} style={[styles.input, { minHeight: 80 }]} />
            <Button label={t('community.send')} onPress={send} loading={m.isPending} disabled={title.trim().length < 3} />
          </>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  list: { padding: 15, gap: 10, paddingBottom: 100 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: palette.white, borderRadius: 16, padding: 12, borderWidth: 1, borderColor: palette.line },
  emoji: { width: 42, height: 42, borderRadius: 21, backgroundColor: palette.violet50, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontFamily: fonts.bold, fontSize: 15, color: palette.ink800 },
  cardMeta: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500, marginTop: 2 },
  pill: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.white, backgroundColor: palette.rose500, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, overflow: 'hidden' },
  pillDone: { color: palette.ink700, backgroundColor: palette.ink100 },
  pillNew: { color: palette.rose700, backgroundColor: palette.rose100 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: palette.white, borderRadius: 12, paddingHorizontal: 12, borderWidth: 1, borderColor: palette.line },
  searchInput: { flex: 1, paddingVertical: 10, fontFamily: fonts.medium, fontSize: 14.5, color: palette.ink800 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  section: { fontFamily: fonts.bold, fontSize: 12.5, letterSpacing: 0.6, color: palette.ink500, marginTop: 8, textTransform: 'uppercase' },
  link: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.rose500, marginTop: 8 },
  empty: { fontFamily: fonts.medium, fontSize: 14, color: palette.ink500, textAlign: 'center' },
  emptyBox: { alignItems: 'center', gap: 10, marginTop: 30, paddingHorizontal: 20 },
  emptyTitle: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800, textAlign: 'center' },
  activity: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: palette.white, borderRadius: 14, padding: 12 },
  activityText: { flex: 1, fontFamily: fonts.medium, fontSize: 14, color: palette.ink700 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: palette.white, padding: 20, gap: 12, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingBottom: 34 },
  sheetMsg: { fontFamily: fonts.semibold, fontSize: 14.5, color: palette.ink700, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: palette.line, borderRadius: 12, padding: 12, fontFamily: fonts.medium, fontSize: 14.5, color: palette.ink800, textAlignVertical: 'top' },
});
