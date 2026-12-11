import Constants from 'expo-constants';
import * as AppleAuthentication from 'expo-apple-authentication';
import { Platform } from 'react-native';
import { GoogleId } from '../../modules/google-id/src';
import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { isAnonymous } from './auth';
import { supabase } from './supabase';
import i18n from '@/i18n';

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

// ---------------------------------------------------------------------------
// B-26b: Native Google — kullanıcı Supabase alan adını görmez.
// iOS: ASWebAuthenticationSession + PKCE ile doğrudan accounts.google.com (iOS istemcisi, gizli anahtar yok).
// Android: Credential Manager sistem hesap seçicisi. İkisinde de nonce kontrolü açık kalır.
type Extra = { googleWebClientId?: string; googleIosClientId?: string };
const extra = (Constants.expoConfig?.extra ?? {}) as Extra;

/** RN'in URL/URLSearchParams desteği kısmi → elle. */
const qs = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
export function queryParam(url: string, key: string): string | null {
  const part = url.split(/[?#]/).slice(1).join('&');
  for (const kv of part.split('&')) {
    const [k, v = ''] = kv.split('=');
    if (decodeURIComponent(k) === key) return decodeURIComponent(v.replace(/\+/g, ' '));
  }
  return null;
}
const b64url = (b64: string) => b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function nonces() {
  const raw = Crypto.randomUUID();
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, raw);
  return { raw, hashed };
}

type NativeGoogle = { ok: true; idToken: string; rawNonce: string } | { ok: false; cancelled: boolean; fallback: boolean };

async function iosGoogleIdToken(): Promise<NativeGoogle> {
  const clientId = extra.googleIosClientId;
  if (!clientId) return { ok: false, cancelled: false, fallback: true };
  const scheme = `com.googleusercontent.apps.${clientId.replace('.apps.googleusercontent.com', '')}`;
  const redirectUri = `${scheme}:/oauth2redirect`;
  const verifier = (Crypto.randomUUID() + Crypto.randomUUID()).replace(/-/g, '');
  const challenge = b64url(
    await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, { encoding: Crypto.CryptoEncoding.BASE64 }),
  );
  const { raw, hashed } = await nonces();
  const state = Crypto.randomUUID();
  const q = qs({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    code_challenge: challenge,
    code_challenge_method: 'S256',
    nonce: hashed,
    state,
    prompt: 'select_account',
    // Google sayfaları uygulama dilinde açılsın (İngilizce "Processing your request" + çeviri uyarısı yerine).
    hl: (i18n.language || 'tr').slice(0, 2),
  });
  const res = await WebBrowser.openAuthSessionAsync(`https://accounts.google.com/o/oauth2/v2/auth?${q}`, redirectUri);
  if (res.type !== 'success') return { ok: false, cancelled: true, fallback: false };
  const code = queryParam(res.url, 'code');
  if (!code || queryParam(res.url, 'state') !== state) return { ok: false, cancelled: false, fallback: true };
  const tok = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: qs({ client_id: clientId, code, code_verifier: verifier, grant_type: 'authorization_code', redirect_uri: redirectUri }),
  });
  const json = (await tok.json()) as { id_token?: string };
  return json.id_token ? { ok: true, idToken: json.id_token, rawNonce: raw } : { ok: false, cancelled: false, fallback: true };
}

async function androidGoogleIdToken(): Promise<NativeGoogle> {
  if (!GoogleId || !extra.googleWebClientId) return { ok: false, cancelled: false, fallback: true };
  const { raw, hashed } = await nonces();
  try {
    const r = await GoogleId.signIn(extra.googleWebClientId, hashed);
    return { ok: true, idToken: r.idToken, rawNonce: raw };
  } catch (e) {
    const code = typeof e === 'object' && e && 'code' in e ? String((e as { code: unknown }).code) : '';
    return code === 'E_CANCELLED' ? { ok: false, cancelled: true, fallback: false } : { ok: false, cancelled: false, fallback: true };
  }
}

export async function signInWithGoogle(): Promise<SocialResult> {
  try {
    const native = Platform.OS === 'ios' ? await iosGoogleIdToken() : Platform.OS === 'android' ? await androidGoogleIdToken() : null;
    if (native?.ok) return completeWithIdToken('google', native.idToken, native.rawNonce);
    if (native && !native.fallback) return { status: 'cancelled' };
    return await browserGoogle();
  } catch {
    return browserGoogle();
  }
}

/** Yedek yol: Supabase üzerinden tarayıcı OAuth (native yol çalışmazsa). */
async function browserGoogle(): Promise<SocialResult> {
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
