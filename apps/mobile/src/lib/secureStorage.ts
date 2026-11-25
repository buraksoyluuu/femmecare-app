import AsyncStorage from '@react-native-async-storage/async-storage';
import aesjs from 'aes-js';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

/**
 * Supabase oturumu için şifreli depolama.
 * SecureStore ~2 KB sınırı yüzünden oturum AsyncStorage'da AES-256-CTR ile şifreli tutulur;
 * her yazımda yeni bir anahtar üretilir ve yalnızca anahtar Keychain/Keystore'da (SecureStore) saklanır.
 */
const keyName = (k: string) => `fc.k.${k.replace(/[^A-Za-z0-9._-]/g, '_')}`;

export function encrypt(plain: string, key: Uint8Array): string {
  const ctr = new aesjs.ModeOfOperation.ctr(key, new aesjs.Counter(1));
  return aesjs.utils.hex.fromBytes(ctr.encrypt(aesjs.utils.utf8.toBytes(plain)));
}

export function decrypt(hex: string, key: Uint8Array): string {
  const ctr = new aesjs.ModeOfOperation.ctr(key, new aesjs.Counter(1));
  return aesjs.utils.utf8.fromBytes(ctr.decrypt(aesjs.utils.hex.toBytes(hex)));
}

export const secureSessionStorage = {
  async getItem(key: string): Promise<string | null> {
    const enc = await AsyncStorage.getItem(key);
    if (!enc) return null;
    const hexKey = await SecureStore.getItemAsync(keyName(key));
    if (!hexKey) return null;
    try {
      return decrypt(enc, aesjs.utils.hex.toBytes(hexKey));
    } catch {
      return null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    const k = Crypto.getRandomBytes(32);
    await SecureStore.setItemAsync(keyName(key), aesjs.utils.hex.fromBytes(k), { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK });
    await AsyncStorage.setItem(key, encrypt(value, k));
  },
  async removeItem(key: string): Promise<void> {
    await AsyncStorage.removeItem(key);
    await SecureStore.deleteItemAsync(keyName(key));
  },
};
