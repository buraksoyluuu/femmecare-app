import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

const KEY = 'fc.push.token.v1';

/**
 * Sunucu push'u için Expo push token'ını kaydeder (NT8). İzin istemez: izin NT6/OB9 akışında alınır;
 * izin verilmişse her açılışta token'ı yeniler (kullanıcı değişince de).
 */
export async function registerPushToken(userId: string) {
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return null;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) return null;
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  const cached = await AsyncStorage.getItem(KEY);
  if (cached === `${userId}:${token}`) return token;
  const { error } = await supabase.rpc('register_push_token', { p_token: token, p_platform: Platform.OS === 'ios' ? 'ios' : 'android' });
  if (!error) await AsyncStorage.setItem(KEY, `${userId}:${token}`);
  return token;
}

/** Çıkışta bu cihazın token'ını hesaptan ayırır (başkasının bildirimi bu cihaza gelmesin). */
export async function unregisterPushToken() {
  const cached = await AsyncStorage.getItem(KEY);
  if (!cached) return;
  const token = cached.slice(cached.indexOf(':') + 1);
  await supabase.rpc('unregister_push_token', { p_token: token }).then(
    () => undefined,
    () => undefined,
  );
  await AsyncStorage.removeItem(KEY);
}

/** Oturum açıkken token'ı kaydeder; gelen push'ta Bildirim Merkezi'ni tazeler. */
export function usePushRegistration(userId: string | undefined) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!userId) return;
    const run = () => {
      void registerPushToken(userId).catch(() => undefined);
    };
    run();
    const app = AppState.addEventListener('change', (s) => {
      if (s === 'active') run();
    });
    const recv = Notifications.addNotificationReceivedListener(() => {
      void qc.invalidateQueries({ queryKey: ['inbox'] });
    });
    return () => {
      app.remove();
      recv.remove();
    };
  }, [userId, qc]);
}
