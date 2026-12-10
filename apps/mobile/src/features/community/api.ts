import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';
import type { ActivityItem, CommunityGroup, CommunityStatus, FeedPost, GroupListItem, PostDetail, WriteResult } from '@/types/database';

export const ck = {
  groups: ['community', 'groups'] as const,
  feed: (group: string | null) => ['community', 'feed', group] as const,
  post: (id: string) => ['community', 'post', id] as const,
  status: ['community', 'status'] as const,
  groupList: ['community', 'groupList'] as const,
  activity: ['community', 'activity'] as const,
  all: ['community'] as const,
};

const PAGE = 20;

export function useGroups() {
  return useQuery({
    queryKey: ck.groups,
    staleTime: 30 * 60_000,
    queryFn: async (): Promise<CommunityGroup[]> => {
      const { data, error } = await supabase.from('community_groups').select('*').eq('active', true).order('sort');
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useFeed(group: string | null) {
  return useInfiniteQuery({
    queryKey: ck.feed(group),
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }): Promise<FeedPost[]> => {
      const { data, error } = await supabase.rpc('get_feed', { p_group: group, p_before: pageParam, p_limit: PAGE });
      if (error) throw error;
      return data ?? [];
    },
    getNextPageParam: (last) => (last.length === PAGE ? last[last.length - 1].created_at : undefined),
  });
}

export function usePost(id: string) {
  return useQuery({
    queryKey: ck.post(id),
    queryFn: async (): Promise<PostDetail | null> => {
      const { data, error } = await supabase.rpc('get_post', { p_id: id });
      if (error) throw error;
      return data;
    },
  });
}

export function useCommunityStatus(enabled = true) {
  return useQuery({
    queryKey: ck.status,
    enabled,
    queryFn: async (): Promise<CommunityStatus> => {
      const { data, error } = await supabase.rpc('my_community_status');
      if (error) throw error;
      return data;
    },
  });
}

function useInvalidate() {
  const qc = useQueryClient();
  return (postId?: string) => {
    qc.invalidateQueries({ queryKey: ['community', 'feed'] });
    qc.invalidateQueries({ queryKey: ck.status });
    if (postId) qc.invalidateQueries({ queryKey: ck.post(postId) });
  };
}

export function useCreatePost() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (v: { group: string; body: string; anonymous: boolean }): Promise<WriteResult> => {
      const { data, error } = await supabase.rpc('create_post', { p_group: v.group, p_body: v.body, p_anonymous: v.anonymous });
      if (error) throw error;
      return data;
    },
    onSuccess: (r) => r.ok && inv(),
  });
}

export function useCreateReply(postId: string) {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (v: { body: string; anonymous: boolean }): Promise<WriteResult> => {
      const { data, error } = await supabase.rpc('create_reply', { p_post: postId, p_body: v.body, p_anonymous: v.anonymous });
      if (error) throw error;
      return data;
    },
    onSuccess: (r) => r.ok && inv(postId),
  });
}

export function useToggleLike(postId: string) {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('toggle_like', { p_post: postId });
      if (error) throw error;
      return data;
    },
    onSuccess: () => inv(postId),
  });
}

export function useDeleteContent(postId: string) {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (v: { type: 'post' | 'reply'; id: string }) => {
      const { error } = await supabase.rpc('delete_my_content', { p_type: v.type, p_id: v.id });
      if (error) throw error;
    },
    onSuccess: () => inv(postId),
  });
}

export function useReport() {
  return useMutation({
    mutationFn: async (v: { type: 'post' | 'reply'; id: string; reason: string; note?: string }) => {
      const { error } = await supabase.rpc('report_content', { p_type: v.type, p_id: v.id, p_reason: v.reason, p_note: v.note ?? null });
      if (error) throw error;
    },
  });
}

/** App Store 1.2: içeriğin yazarını engelle; akış ve gönderi yeniden yüklenir. */
export function useBlockAuthor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { type: 'post' | 'reply'; id: string }) => {
      const { data, error } = await supabase.rpc('block_author', { p_type: v.type, p_id: v.id });
      if (error) throw error;
      return data as { ok: boolean; code?: string };
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ck.all }),
  });
}

export function useBlockCount(enabled: boolean) {
  return useQuery({
    queryKey: [...ck.all, 'blocks'],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('my_block_count');
      if (error) throw error;
      return (data as number) ?? 0;
    },
  });
}

export function useUnblockAll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('unblock_all');
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ck.all }),
  });
}

export function useAcceptRules() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (alias: string) => {
      const { data, error } = await supabase.rpc('accept_community_rules', { p_alias: alias.trim() });
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ck.status }),
  });
}

export function useAppeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id: string; text: string }) => {
      const { data, error } = await supabase.rpc('submit_appeal', { p_sanction: v.id, p_text: v.text });
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ck.status }),
  });
}

export const REPORT_REASONS = ['harassment', 'misinformation', 'personal_info', 'spam', 'self_harm', 'medical_emergency', 'other'] as const;

/** İstemci ön kontrolü (sunucu asıl hakemdir): CS5 kişisel bilgi uyarısı yazarken gösterilir. */
export function looksLikePII(text: string): boolean {
  const t = text.toLowerCase();
  return (
    /(\+?90[\s.-]?)?0?5\d{2}[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}/.test(t) ||
    /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/.test(t) ||
    /(^|\D)[1-9]\d{10}(\D|$)/.test(t) ||
    /(instagram\.com|t\.me\/|wa\.me\/|whatsapp)/.test(t)
  );
}

export function timeAgo(iso: string, now = new Date()): { key: string; n?: number } {
  const m = Math.floor((now.getTime() - new Date(iso).getTime()) / 60000);
  if (m < 1) return { key: 'now' };
  if (m < 60) return { key: 'm', n: m };
  if (m < 60 * 24) return { key: 'h', n: Math.floor(m / 60) };
  return { key: 'd', n: Math.floor(m / (60 * 24)) };
}

// --- Gruplar (C4/C5/C12/CS9) ------------------------------------------------------------------

export function useGroupList() {
  return useQuery({
    queryKey: ck.groupList,
    staleTime: 60_000,
    queryFn: async (): Promise<GroupListItem[]> => {
      const { data, error } = await supabase.rpc('list_groups');
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useActivity(enabled: boolean) {
  return useQuery({
    queryKey: ck.activity,
    enabled,
    queryFn: async (): Promise<ActivityItem[]> => {
      const { data, error } = await supabase.rpc('my_activity', { p_limit: 20 });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useGroupMembership() {
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: ck.groupList });
  const join = useMutation({
    mutationFn: async (group: string) => {
      const { data, error } = await supabase.rpc('join_group', { p_group: group });
      if (error) throw error;
      return data;
    },
    onSuccess: done,
  });
  const leave = useMutation({
    mutationFn: async (group: string) => {
      const { error } = await supabase.rpc('leave_group', { p_group: group });
      if (error) throw error;
    },
    onSuccess: done,
  });
  const notify = useMutation({
    mutationFn: async (v: { group: string; on: boolean }) => {
      const { error } = await supabase.rpc('set_group_notify', { p_group: v.group, p_on: v.on });
      if (error) throw error;
    },
    onSuccess: done,
  });
  return { join, leave, notify };
}

export async function markGroupSeen(group: string) {
  await supabase.rpc('mark_group_seen', { p_group: group });
}

export function useSuggestGroup() {
  return useMutation({
    mutationFn: async (v: { title: string; description: string }) => {
      const { data, error } = await supabase.rpc('suggest_group', { p_title: v.title, p_description: v.description });
      if (error) throw error;
      return data;
    },
  });
}

/** Sayıları kısaltır: 2100 → 2,1B (tr) / 2.1K (en). */
export function compactCount(n: number, lang: string): string {
  if (n < 1000) return String(n);
  const v = (n / 1000).toFixed(1).replace(/\.0$/, '');
  return lang === 'tr' ? `${v.replace('.', ',')}B` : `${v}K`;
}

/** B-52: topluluk takma adını değiştir (7 günde bir; benzersiz). */
export function useUpdateAlias() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (alias: string): Promise<{ ok: boolean; code?: 'invalid' | 'taken' | 'too_soon' | 'not_member' | 'auth'; next?: string }> => {
      const { data, error } = await supabase.rpc('update_community_alias', { p_alias: alias.trim() });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ck.status });
      qc.invalidateQueries({ queryKey: ['community', 'feed'] });
    },
  });
}
