import type { Session } from '@supabase/supabase-js';

import { supabase } from './supabase';

/**
 * Hesapsız başla (H1–H4): Oturum yoksa anonim kullanıcı açılır.
 * Kullanıcı soft gate'te (G1–G5) hesap bağladığında aynı user_id korunur,
 * böylece girilen döngü/kayıt verisi kaybolmaz.
 */
export async function ensureSession(): Promise<Session> {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session;

  const { data: anon, error } = await supabase.auth.signInAnonymously();
  if (error || !anon.session) throw error ?? new Error('Anonim oturum açılamadı');
  return anon.session;
}

/** Anonim hesabı e-posta + şifreye yükseltir (doğrulama e-postası gider). */
export async function linkEmail(email: string, password: string) {
  return supabase.auth.updateUser({ email, password });
}

export function isAnonymous(session: Session | null): boolean {
  return Boolean(session?.user.is_anonymous);
}
