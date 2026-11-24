import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';

import { isAnonymous } from './auth';
import { supabase } from './supabase';

type Provider = 'apple' | 'google';
export type SocialResult =
  | { status: 'ok'; linked: boolean }
  | { status: 'cancelled' }
  | { status: 'error'; error: unknown };

/**
 * Sosyal girişte tek akış:
 * 1) Anonim kullanıcı → kimlik aynı kullanıcıya BAĞLANIR (veri yerinde kalır).
 * 2) Bu Apple/Google hesabı zaten başka bir FemmeCare hesabına bağlıysa →
 *    o hesaba giriş yapılır ve anonim veri o hesaba BİRLEŞTİRİLİR.
 * 3) Anonim değilse → doğrudan giriş.
 */
async function completeWithIdToken(provider: Provider, token: string, nonce?: string): Promise<SocialResult> {
  const { data } = await supabase.auth.getSession();

  if (!isAnonymous(data.session)) {
    const { error } = await supabase.auth.signInWithIdToken({ provider, token, nonce });
    return error ? { status: 'error', error } : { status: 'ok', linked: false };
  }

  const link = await supabase.auth.linkIdentity({ provider, token, nonce });
  if (!link.error) return { status: 'ok', linked: true };

  // Kimlik başka bir hesaba ait: o hesaba geç ve anonim veriyi birleştir.
  const { data: mergeToken } = await supabase.rpc('create_merge_token');
  const signIn = await supabase.auth.signInWithIdToken({ provider, token, nonce });
  if (signIn.error) return { status: 'error', error: signIn.error };
  if (mergeToken) await supabase.rpc('claim_merge_token', { p_token: mergeToken });
  return { status: 'ok', linked: false };
}

export const appleSignInAvailable = () => AppleAuthentication.isAvailableAsync();

export async function signInWithApple(): Promise<SocialResult> {
  try {
    const rawNonce = Crypto.randomUUID();
    const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);

    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      ],
      nonce: hashedNonce,
    });
    if (!credential.identityToken) return { status: 'error', error: new Error('Apple kimlik jetonu yok') };

    const result = await completeWithIdToken('apple', credential.identityToken, rawNonce);

    // Apple adı yalnızca ilk girişte verir; varsa profile yaz.
    const name = credential.fullName?.givenName;
    if (result.status === 'ok' && name) {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        await supabase.from('profiles').update({ display_name: name.slice(0, 40) }).eq('id', data.user.id).is('display_name', null);
      }
    }
    return result;
  } catch (e: unknown) {
    if (typeof e === 'object' && e && 'code' in e && (e as { code: string }).code === 'ERR_REQUEST_CANCELED') {
      return { status: 'cancelled' };
    }
    return { status: 'error', error: e };
  }
}

export { completeWithIdToken };
