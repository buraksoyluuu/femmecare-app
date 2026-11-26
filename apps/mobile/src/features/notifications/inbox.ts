import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';

export type InboxItem = { id: string; type: 'expert' | 'community' | 'moderation' | 'partner' | 'announcement'; title: string; body: string; deeplink: string | null; read_at: string | null; created_at: string };

/** N6 Bildirim Merkezi: sunucudan gelen bildirimler (push gitmese de burada görünür). */
export function useInbox() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ['inbox', session?.user.id],
    enabled: !!session,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select('id, type, title, body, deeplink, read_at, created_at')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as InboxItem[];
    },
    refetchInterval: 120_000,
  });
}

export function useUnreadCount() {
  const inbox = useInbox();
  return (inbox.data ?? []).filter((n) => !n.read_at).length;
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids?: string[]) => {
      const { error } = await supabase.rpc('mark_notifications_read', { p_ids: ids ?? null });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inbox'] }),
  });
}
