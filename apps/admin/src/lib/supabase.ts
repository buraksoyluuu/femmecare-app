import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
if (!url || !key) throw new Error('VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY eksik (.env.local)');

// Panel oturumu sekme kapanınca biter (sessionStorage) — paylaşılan bilgisayarlarda güvenli varsayılan.
export const supabase = createClient(url, key, {
  auth: { storage: window.sessionStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

export type Role = 'admin' | 'editor' | 'expert' | 'moderator';
export type Staff = { user_id: string; role: Role; display_name: string; title: string | null };

export const can = (s: Staff | null, ...roles: Role[]) => !!s && (s.role === 'admin' || roles.includes(s.role));

export function errText(e: unknown): string {
  if (!e) return '';
  const m = (e as { message?: string }).message ?? String(e);
  if (/forbidden|permission|42501/.test(m)) return 'Bu işlem için yetkin yok.';
  if (/check constraint/.test(m)) return 'Kural ihlali: yayın için uzman onayı gerekir.';
  if (/duplicate key|unique/.test(m)) return 'Bu kayıt zaten var (slug / dil tekrarı).';
  return m;
}
