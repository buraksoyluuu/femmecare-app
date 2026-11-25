import { router } from 'expo-router';

import { supabase } from './supabase';

/** Soft gate (Figma 11 · H/G/R): hesap gerektiren eylemde kullanıcıyı nedenle birlikte hesap ekranına götürür. */
export type GateReason = 'community' | 'partner' | 'luna' | 'pro' | 'report' | 'backup';

export async function hasAccount(): Promise<boolean> {
  const { data } = await supabase.auth.getSession();
  const u = data.session?.user;
  return !!u && !u.is_anonymous;
}

export function openAccountGate(reason: GateReason) {
  router.push({ pathname: '/auth', params: { reason } });
}

/** Hesap varsa true; yoksa gate'i açar ve false döner. */
export async function requireAccount(reason: GateReason): Promise<boolean> {
  if (await hasAccount()) return true;
  openAccountGate(reason);
  return false;
}
