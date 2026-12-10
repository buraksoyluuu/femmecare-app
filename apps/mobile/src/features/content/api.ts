import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { modeConfig } from '@/features/mode/config';
import type { Mode } from '@/features/onboarding/model';
import { supabase } from '@/lib/supabase';
import type { Article, Story } from '@/types/database';

export const contentKeys = {
  stories: (locale: string, mode: Mode) => ['stories', locale, mode] as const,
  views: ['story_views'] as const,
  articles: (locale: string, category: string | null, mode: Mode) => ['articles', locale, category, mode] as const,
  article: (id: string) => ['article', id] as const,
};

/** Madde 1: hikâyeler mod config'ine göre — yanlış moda ait konu ve terim içeren hikâye gösterilmez. */
export function storiesForMode(list: Story[], mode: Mode): Story[] {
  const cfg = modeConfig(mode);
  return list.filter((s) => {
    if (!cfg.storyTopics.includes(s.topic) && s.topic !== 'forYou') return false;
    if (!cfg.storyBlocklist) return true;
    const text = [s.title, ...(s.slides ?? []).map((x) => JSON.stringify(x))].join(' ');
    return !cfg.storyBlocklist.test(text);
  });
}

export function useStories(locale: 'tr' | 'en', mode: Mode) {
  return useQuery({
    queryKey: contentKeys.stories(locale, mode),
    queryFn: async (): Promise<Story[]> => {
      const { data, error } = await supabase
        .from('stories')
        .select('*')
        .eq('status', 'published')
        .eq('locale', locale)
        .contains('modes', [mode])
        .order('sort')
        .order('published_at', { ascending: false });
      if (error) throw error;
      return storiesForMode(data ?? [], mode);
    },
    staleTime: 10 * 60_000,
  });
}

export function useStoryViews() {
  return useQuery({
    queryKey: contentKeys.views,
    // Kalıcı önbellek JSON'dur: Set saklanamaz, dizi saklanır ve select ile Set'e çevrilir.
    select: toSet,
    queryFn: async (): Promise<string[]> => {
      const { data, error } = await supabase.from('story_views').select('story_id');
      if (error) throw error;
      return (data ?? []).map((v) => v.story_id);
    },
  });
}

export function useMarkStoryViewed() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (storyId: string) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      await supabase.from('story_views').upsert({ user_id: auth.user.id, story_id: storyId }, { onConflict: 'user_id,story_id', ignoreDuplicates: true });
      // B-12: izlenen hikâye sayısı rozet açar (stories_5 → Luna'ya okuma gözlüğü).
      const { data } = await supabase.rpc('check_badges');
      return ((data as { new?: string[] } | null)?.new ?? []) as string[];
    },
    onSuccess: (fresh) => {
      qc.invalidateQueries({ queryKey: contentKeys.views });
      if (fresh?.length) qc.invalidateQueries({ queryKey: ['badges'] });
    },
  });
}

export function useArticles(locale: 'tr' | 'en', mode: Mode, category: string | null = null) {
  return useQuery({
    queryKey: contentKeys.articles(locale, category, mode),
    queryFn: async (): Promise<Article[]> => {
      let q = supabase
        .from('articles')
        .select('id,slug,locale,category,modes,title,summary,body,read_minutes,cover_emoji,approved_by,published_at')
        .eq('status', 'published') // ekip hesabı taslakları da okuyabilir; uygulama yalnızca yayındakini gösterir
        .eq('locale', locale)
        .contains('modes', [mode])
        .order('published_at', { ascending: false });
      if (category) q = q.eq('category', category);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as Article[];
    },
    staleTime: 10 * 60_000,
  });
}

export function useArticle(id: string) {
  return useQuery({
    queryKey: contentKeys.article(id),
    queryFn: async (): Promise<Article | null> => {
      const { data, error } = await supabase.from('articles').select('*').eq('id', id).eq('status', 'published').maybeSingle();
      if (error) throw error;
      return data as Article | null;
    },
  });
}

export { groupStories } from './stories';

// --- LB2 kütüphane: kaydettiklerim / okuduklarım + S10 gizlenen kategoriler -------------------

export const libraryKeys = { saves: ['article_saves'] as const, reads: ['article_reads'] as const };

function useIdSet(table: 'article_saves' | 'article_reads') {
  return useQuery({
    queryKey: table === 'article_saves' ? libraryKeys.saves : libraryKeys.reads,
    // Kalıcı önbellek JSON'dur: Set saklanamaz, dizi saklanır ve select ile Set'e çevrilir.
    select: toSet,
    queryFn: async (): Promise<string[]> => {
      const { data, error } = await supabase.from(table).select('article_id');
      if (error) throw error;
      return (data ?? []).map((r) => r.article_id);
    },
  });
}

export const useSavedArticles = () => useIdSet('article_saves');
export const useReadArticles = () => useIdSet('article_reads');

export function useToggleSave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id: string; saved: boolean }) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      if (v.saved) await supabase.from('article_saves').delete().eq('article_id', v.id);
      else await supabase.from('article_saves').insert({ user_id: auth.user.id, article_id: v.id });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: libraryKeys.saves }),
  });
}

export async function markArticleRead(id: string) {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;
  await supabase.from('article_reads').upsert({ user_id: auth.user.id, article_id: id, read_at: new Date().toISOString() }, { onConflict: 'user_id,article_id' });
}

/** Belirli id'lerin makalelerini getirir (kaydettiklerim/okuduklarım listeleri için). */
export function useArticlesByIds(ids: string[]) {
  return useQuery({
    queryKey: ['articles', 'byIds', [...ids].sort().join(',')],
    enabled: ids.length > 0,
    queryFn: async (): Promise<Article[]> => {
      const { data, error } = await supabase
        .from('articles')
        .select('id,slug,locale,category,modes,title,summary,body,read_minutes,cover_emoji,approved_by,published_at')
        .in('id', ids)
        .eq('status', 'published');
      if (error) throw error;
      return (data ?? []) as Article[];
    },
  });
}

/** S10: açılmadan önce uyarı gösterilen hassas kategoriler. */
export const SENSITIVE_CATEGORIES = ['loss'];

function toSet(ids: unknown): Set<string> {
  return new Set(Array.isArray(ids) ? (ids as string[]) : []);
}
