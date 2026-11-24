import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';

import { supabase } from './supabase';

/**
 * Tek akış: Uygulama her zaman bir oturumla açılır.
 * - "Hemen başla": anonim kullanıcı (H1–H4).
 * - "Hesap oluştur": AYNI anonim kullanıcıya e-posta bağlanır → user_id değişmez,
 *   girilen döngü/kayıt verisi taşınmaz, olduğu yerde kalır.
 * - "Giriş yap": mevcut hesaba geçilir (anonim oturumdaki veri o hesaba aktarılmaz).
 */
export async function ensureSession(): Promise<Session> {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session;

  const { data: anon, error } = await supabase.auth.signInAnonymously();
  if (error || !anon.session) throw error ?? new Error('Anonim oturum açılamadı');
  return anon.session;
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

/** Mevcut hesapla giriş. */
export function signIn(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email, password });
}

/** Çıkış: ardından yeni bir anonim oturum açılır, uygulama hesapsız devam eder. */
export async function signOut() {
  await supabase.auth.signOut();
  return ensureSession();
}
