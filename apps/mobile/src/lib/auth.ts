import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { track } from '@/features/analytics';

import { supabase } from './supabase';
import { unregisterPushToken } from '@/features/notifications/push';

/**
 * Tek akış: Uygulama her zaman bir oturumla açılır.
 * - "Hemen başla": anonim kullanıcı (H1–H4).
 * - "Hesap oluştur": AYNI anonim kullanıcıya e-posta bağlanır → user_id değişmez,
 *   girilen döngü/kayıt verisi taşınmaz, olduğu yerde kalır.
 * - "Giriş yap": mevcut hesaba geçilir; anonim oturumdaki veri o hesaba birleştirilir.
 */
let inflight: Promise<Session> | null = null;
/** Aynı anda birden çok çağrı (çıkış + oturum dinleyicisi) tek anonim oturum açar. */
export function ensureSession(): Promise<Session> {
  inflight ??= (async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) return data.session;
    const { data: anon, error } = await supabase.auth.signInAnonymously();
    if (error || !anon.session) throw error ?? new Error('Anonim oturum açılamadı');
    return anon.session;
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}

export function isAnonymous(session: Session | null): boolean {
  return Boolean(session?.user.is_anonymous);
}

const authRedirect = () => Linking.createURL('/auth/callback');

/**
 * Hesap oluştur.
 * Anonim kullanıcıda: 1) e-posta bağlanır ve doğrulama maili gider,
 * 2) doğrulama sonrası şifre setPassword() ile atanır (Supabase sırası budur).
 */
export async function createAccount(email: string) {
  const { data } = await supabase.auth.getSession();
  if (isAnonymous(data.session)) {
    return supabase.auth.updateUser({ email }, { emailRedirectTo: authRedirect() });
  }
  return { data: null, error: new Error('Zaten kalıcı bir hesapla oturum açık') };
}

/** E-posta doğrulandıktan sonra şifre ata. */
export function setPassword(password: string) {
  return supabase.auth.updateUser({ password });
}

/**
 * Mevcut hesapla giriş. Anonim oturumdan geliniyorsa, o oturumda girilen veri
 * giriş yapılan hesaba birleştirilir (çakışan günlerde hesabın kaydı korunur).
 */
export async function signIn(email: string, password: string) {
  const { data: current } = await supabase.auth.getSession();
  let mergeToken: string | null = null;
  if (isAnonymous(current.session)) {
    const { data: token } = await supabase.rpc('create_merge_token');
    mergeToken = token ?? null;
  }

  const result = await supabase.auth.signInWithPassword({ email, password });
  if (result.error || !mergeToken) return { ...result, merge: null };

  const { data: merge } = await supabase.rpc('claim_merge_token', { p_token: mergeToken });
  return { ...result, merge };
}

/** Çıkış: ardından yeni bir anonim oturum açılır, uygulama hesapsız devam eder. */
export async function signOut() {
  track('logout');
  await unregisterPushToken();
  await supabase.auth.signOut();
  return ensureSession();
}
