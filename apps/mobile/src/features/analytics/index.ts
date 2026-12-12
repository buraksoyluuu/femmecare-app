import { isProd } from '@/config/env';

/**
 * Firebase Analytics (yalnızca prod derleme). ⚖️ Sağlık verisi ASLA gönderilmez: belirti, regl, ruh hali, gebelik
 * haftası, mod, kayıt içeriği yok. Yalnızca olay adı + izinli kısa parametreler (yer, tür, plan). Kullanıcı kimliği
 * bağlanmaz; reklam kimliği toplanmaz (firebase.json). Kullanıcı Profil > Gizlilik'ten kapatabilir.
 */
type Params = Record<string, string | number | boolean>;
// ⚠️ Firebase'in ayrılmış parametreleri (ör. "items" yalnızca dizi kabul eder; sayı verilirse iOS SDK uygulamayı çökertir)
// burada ASLA bulunmamalı — analytics.test.ts bunu denetler.
export const RESERVED = ['items', 'value', 'currency', 'transaction_id', 'item_id', 'item_name'] as const;
const ALLOWED = new Set(['placement', 'kind', 'plan', 'trigger', 'method', 'source', 'screen', 'result', 'locale', 'item_count', 'color', 'bg', 'reason']);
export const ALLOWED_PARAMS = ALLOWED;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let fa: any | null | undefined;
function sdk() {
  if (fa !== undefined) return fa;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    fa = isProd ? require('@react-native-firebase/analytics') : null;
  } catch {
    fa = null;
  }
  return fa;
}

export const clean = (p?: Params): Params | undefined => {
  if (!p) return undefined;
  const out: Params = {};
  for (const [k, v] of Object.entries(p)) {
    if (!ALLOWED.has(k) || (RESERVED as readonly string[]).includes(k) || v === undefined || v === null) continue;
    out[k] = typeof v === 'string' ? v.slice(0, 60) : v;
  }
  return out;
};

/** Ekran adı: dinamik parçalar (tarih, kimlik) atılır → "/log/[date]" gibi. */
export const screenName = (segments: string[]) =>
  '/' + segments.filter((s) => !s.startsWith('(')).join('/') || '/';

export function track(name: string, params?: Params) {
  const m = sdk();
  if (!m) return;
  try {
    void m.logEvent(m.getAnalytics(), name, clean(params));
  } catch {
    /* analitik uygulamayı asla bozmaz */
  }
}

export function trackScreen(screen: string) {
  const m = sdk();
  if (!m) return;
  try {
    void m.logScreenView(m.getAnalytics(), { screen_name: screen, screen_class: screen });
  } catch {
    /* yok say */
  }
}

export function setAnalyticsEnabled(on: boolean) {
  const m = sdk();
  if (m) {
    try {
      void m.setAnalyticsCollectionEnabled(m.getAnalytics(), on);
    } catch {
      /* yok say */
    }
  }
  const c = crash();
  if (c) {
    try {
      void c.setCrashlyticsCollectionEnabled(c.getCrashlytics(), on);
    } catch {
      /* yok say */
    }
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let fc: any | null | undefined;
function crash() {
  if (fc !== undefined) return fc;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    fc = isProd ? require('@react-native-firebase/crashlytics') : null;
  } catch {
    fc = null;
  }
  return fc;
}

/** Yakalanan JS hatasını Crashlytics'e de yazar (yalnızca prod). Mesaj sağlık verisi içermemeli. */
export function recordCrash(err: Error, screen: string | null) {
  const c = crash();
  if (!c) return;
  try {
    const k = c.getCrashlytics();
    if (screen) void c.setAttribute(k, 'screen', screen.slice(0, 60));
    c.recordError(k, err);
  } catch {
    /* yok say */
  }
}

/** Akış izi: çökme raporunda son adımlar görünür (yalnızca ekran/eylem adı). */
export function crashLog(line: string) {
  const c = crash();
  if (!c) return;
  try {
    c.log(c.getCrashlytics(), line.slice(0, 120));
  } catch {
    /* yok say */
  }
}
