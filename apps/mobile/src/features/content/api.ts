import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { Mode } from '@/features/onboarding/model';
import { supabase } from '@/lib/supabase';
import type { Article, Story } from '@/types/database';

export const contentKeys = {
  stories: (locale: string, mode: Mode) => ['stories', locale, mode] as const,
  views: ['story_views'] as const,
  articles: (locale: string, category: string | null, mode: Mode) => ['articles', locale, category, mode] as const,
  article: (id: string) => ['article', id] as const,
};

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
      return data ?? [];
    },
    staleTime: 10 * 60_000,
  });
}

export function useStoryViews() {
  return useQuery({
    queryKey: contentKeys.views,
    queryFn: async (): Promise<Set<string>> => {
      const { data, error } = await supabase.from('story_views').select('story_id');
      if (error) throw error;
      return new Set((data ?? []).map((v) => v.story_id));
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
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: contentKeys.views }),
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
