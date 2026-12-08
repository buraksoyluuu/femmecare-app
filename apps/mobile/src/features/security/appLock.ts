import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';
import { create } from 'zustand';

/** Uygulama kilidi (Face ID / Touch ID / parmak izi, yoksa cihaz kodu). Ayar cihazda tutulur; sağlık verisi değildir. */
export const APP_LOCK_KEY = 'fc.applock.on';
/** Arka planda bu süreden uzun kalınca yeniden kilitlenir. */
export const RELOCK_AFTER_MS = 30_000;

type LockState = { enabled: boolean; locked: boolean; loaded: boolean; set: (p: Partial<LockState>) => void };
export const useAppLock = create<LockState>((set) => ({ enabled: false, locked: false, loaded: false, set: (p) => set(p) }));

export async function loadAppLock() {
  const on = Platform.OS !== 'web' && (await AsyncStorage.getItem(APP_LOCK_KEY).catch(() => null)) === '1';
  useAppLock.getState().set({ enabled: on, locked: on, loaded: true });
}

export async function lockAvailable(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
  } catch {
    return false;
  }
}

export async function authenticate(prompt: string, cancel: string): Promise<boolean> {
  try {
    const r = await LocalAuthentication.authenticateAsync({ promptMessage: prompt, cancelLabel: cancel, disableDeviceFallback: false });
    return r.success;
  } catch {
    return false;
  }
}

/** Açmak için önce bir kez doğrulama istenir (yanlışlıkla kilitlenip kalınmasın). */
export async function setAppLock(on: boolean, prompt: string, cancel: string): Promise<boolean> {
  if (on && !(await authenticate(prompt, cancel))) return false;
  await AsyncStorage.setItem(APP_LOCK_KEY, on ? '1' : '0').catch(() => undefined);
  useAppLock.getState().set({ enabled: on, locked: false });
  return true;
}
