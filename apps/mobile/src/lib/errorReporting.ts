import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { recordCrash } from '@/features/analytics';

import { supabase } from './supabase';

const KEY = 'fc.pendingErrors';
type Report = { message: string; stack: string | null; screen: string | null; fatal: boolean };

let current: string | null = null;
export const setCurrentScreen = (s: string | null) => {
  current = s;
};

async function send(r: Report) {
  const { error } = await supabase.from('client_errors' as never).insert({
    message: r.message.slice(0, 2000),
    stack: r.stack?.slice(0, 8000) ?? null,
    screen: r.screen,
    fatal: r.fatal,
    app_version: `${Constants.expoConfig?.version ?? '?'} (${Constants.expoConfig?.ios?.buildNumber ?? Constants.expoConfig?.android?.versionCode ?? '?'})`,
    platform: Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web',
  } as never);
  return !error;
}

/** Hata önce cihaza yazılır (uygulama kapanabilir), sonra gönderilmeye çalışılır. */
export async function reportError(e: unknown, fatal = false) {
  const err = e instanceof Error ? e : new Error(String(e));
  const r: Report = { message: `${err.name}: ${err.message}`, stack: err.stack ?? null, screen: current, fatal };
  recordCrash(err, current);
  try {
    const prev = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]') as Report[];
    await AsyncStorage.setItem(KEY, JSON.stringify([...prev, r].slice(-10)));
  } catch {}
  void flushErrors();
}

export async function flushErrors() {
  try {
    const list = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]') as Report[];
    if (!list.length) return;
    const left: Report[] = [];
    for (const r of list) if (!(await send(r).catch(() => false))) left.push(r);
    await AsyncStorage.setItem(KEY, JSON.stringify(left));
  } catch {}
}

type Handler = (e: unknown, isFatal?: boolean) => void;
declare const ErrorUtils: { getGlobalHandler: () => Handler; setGlobalHandler: (h: Handler) => void } | undefined;

/** Yakalanmamış JS hatalarını kaydeder; ardından varsayılan davranış sürer. */
export function installErrorReporting() {
  if (typeof ErrorUtils === 'undefined') return;
  const prev = ErrorUtils.getGlobalHandler();
  ErrorUtils.setGlobalHandler((e, isFatal) => {
    // Ölümcül hatada uygulama kapanacağı için önce kaydın cihaza yazılmasını bekle (en fazla 1,5 sn).
    const saved = reportError(e, !!isFatal);
    if (!isFatal) return prev(e, isFatal);
    void Promise.race([saved, new Promise((r) => setTimeout(r, 1500))]).finally(() => prev(e, isFatal));
  });
  void flushErrors();
}
