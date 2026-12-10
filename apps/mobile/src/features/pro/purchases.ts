import { Platform } from 'react-native';
import Purchases, { LOG_LEVEL, type PurchasesOffering, type PurchasesPackage } from 'react-native-purchases';

import { env, isProd } from '@/config/env';

/**
 * RevenueCat. app_user_id = Supabase kullanıcı kimliği → webhook entitlements tablosunu günceller.
 * Satın alma yalnızca hesaplı kullanıcıya açık (anonim hesaba bağlı abonelik kaybolabilir).
 */
const apiKey = Platform.OS === 'ios' ? env.revenuecatIos : env.revenuecatAndroid;
export const purchasesAvailable = Platform.OS !== 'web' && !!apiKey;
let configured = false;

export async function identify(uid: string | null) {
  if (!purchasesAvailable) return;
  if (!configured) {
    if (!isProd) Purchases.setLogLevel(LOG_LEVEL.WARN);
    Purchases.configure({ apiKey, appUserID: uid ?? undefined });
    configured = true;
    return;
  }
  if (uid) await Purchases.logIn(uid);
  else await Purchases.logOut().catch(() => undefined);
}

export async function getOffering(): Promise<PurchasesOffering | null> {
  if (!purchasesAvailable || !configured) return null;
  const o = await Purchases.getOfferings();
  return o.current ?? null;
}

/** Madde 6: mağazada (RevenueCat customerInfo) etkin PRO var mı? Sunucu webhook'u gecikse de doğru durum. */
export async function storeHasPro(): Promise<boolean> {
  if (!purchasesAvailable || !configured) return false;
  try {
    const info = await Purchases.getCustomerInfo();
    return !!info?.entitlements?.active?.pro;
  } catch {
    return false;
  }
}

export const PURCHASE_TIMEOUT_MS = 30_000;

/** Belirli sürede sonuçlanmayan sözü 'timeout' hatasıyla reddeder. */
export function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const tm = setTimeout(() => reject(new Error('timeout')), ms);
    p.then(
      (v) => {
        clearTimeout(tm);
        resolve(v);
      },
      (e) => {
        clearTimeout(tm);
        reject(e);
      },
    );
  });
}

/** 'ok-active': mağaza PRO yetkisini anında onayladı (sunucu webhook'unu beklemeye gerek yok). */
export async function buy(pkg: PurchasesPackage): Promise<'ok' | 'ok-active' | 'cancelled'> {
  try {
    const { customerInfo } = await withTimeout(Purchases.purchasePackage(pkg), PURCHASE_TIMEOUT_MS);
    return customerInfo?.entitlements?.active?.pro ? 'ok-active' : 'ok';
  } catch (e) {
    if ((e as { userCancelled?: boolean }).userCancelled) return 'cancelled';
    throw e;
  }
}

export async function restore() {
  if (!purchasesAvailable || !configured) return;
  await Purchases.restorePurchases();
}

export async function manageSubscriptions() {
  if (!purchasesAvailable || !configured) return;
  const info = await Purchases.getCustomerInfo();
  return info.managementURL;
}
