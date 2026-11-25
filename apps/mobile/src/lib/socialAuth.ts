import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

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

// ---------------------------------------------------------------------------
// Google — tarayıcı tabanlı OAuth (nonce kontrolünü kapatmaya gerek yok,
// ek native kütüphane yok, Expo Go'da da çalışır).

WebBrowser.maybeCompleteAuthSession();

const oauthRedirect = () => Linking.createURL('/auth/oauth');

const ACCOUNT_EXISTS_CODES = new Set(['identity_already_exists', 'email_exists', 'user_already_exists']);

type OAuthOutcome ={ ok: true } | { ok: false; cancelled?: boolean; code?: string | null };

function parseParams(url: string) {
  const [, rest = ''] = url.split('?');
  const [query, fragment = ''] = rest.split('#');
  const hashOnly = url.includes('#') && !url.includes('?') ? url.split('#')[1] : '';
  return new URLSearchParams([query, fragment, hashOnly].filter(Boolean).join('&'));
}

async function runBrowserFlow(authUrl: string): Promise<OAuthOutcome> {
  const result = await WebBrowser.openAuthSessionAsync(authUrl, oauthRedirect());
  if (result.type !== 'success') return { ok: false, cancelled: true };

  const params = parseParams(result.url);
  const errorCode = params.get('error_code') ?? params.get('error');
  if (errorCode) return { ok: false, code: errorCode };

  const access_token = params.get('access_token');
  const refresh_token = params.get('refresh_token');
  if (!access_token || !refresh_token) return { ok: false, code: 'missing_tokens' };

  const { error } = await supabase.auth.setSession({ access_token, refresh_token });
  return error ? { ok: false, code: error.message } : { ok: true };
}

async function oauthSignIn(provider: Provider): Promise<OAuthOutcome> {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: oauthRedirect(), skipBrowserRedirect: true },
  });
  if (error || !data.url) return { ok: false, code: error?.message ?? 'no_url' };
  return runBrowserFlow(data.url);
}

export async function signInWithGoogle(): Promise<SocialResult> {
  try {
    const { data } = await supabase.auth.getSession();

    if (!isAnonymous(data.session)) {
      const out = await oauthSignIn('google');
      if (out.ok) return { status: 'ok', linked: false };
      return out.cancelled ? { status: 'cancelled' } : { status: 'error', error: out.code };
    }

    // 1) Anonim kullanıcıya Google kimliğini bağla (veri yerinde kalır).
    const link = await supabase.auth.linkIdentity({
      provider: 'google',
      options: { redirectTo: oauthRedirect(), skipBrowserRedirect: true },
    });
    if (link.error || !link.data.url) return { status: 'error', error: link.error };

    const linked = await runBrowserFlow(link.data.url);
    if (linked.ok) return { status: 'ok', linked: true };
    if (linked.cancelled) return { status: 'cancelled' };
    // Kimlik ya da aynı e-postalı hesap zaten var → o hesaba gir ve birleştir.
    if (!linked.code || !ACCOUNT_EXISTS_CODES.has(linked.code)) return { status: 'error', error: linked.code };

    // 2) Bu Google hesabı başka bir FemmeCare hesabına ait → o hesaba gir, anonim veriyi birleştir.
    const { data: mergeToken } = await supabase.rpc('create_merge_token');
    const signedIn = await oauthSignIn('google');
    if (!signedIn.ok) {
      return signedIn.cancelled ? { status: 'cancelled' } : { status: 'error', error: signedIn.code };
    }
    if (mergeToken) await supabase.rpc('claim_merge_token', { p_token: mergeToken });
    return { status: 'ok', linked: false };
  } catch (e) {
    return { status: 'error', error: e };
  }
}
