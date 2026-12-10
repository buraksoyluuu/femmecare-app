import '@/i18n';

import {
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { type ErrorBoundaryProps, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { NotificationSync } from '@/features/notifications/scheduler';
import { PurchasesSync } from '@/features/pro/PurchasesSync';
import { VersionGate } from '@/features/update/VersionGate';
import { EntitlementRefresher } from '@/features/pro/EntitlementRefresher';
import { AppLock } from '@/features/security/AppLock';
import { ScreenTracker } from '@/features/analytics/ScreenTracker';
import { OutboxSync } from '@/features/sync/OutboxSync';
import { AuthProvider } from '@/providers/AuthProvider';
import { installErrorReporting, reportError } from '@/lib/errorReporting';
import { LanguageSync } from '@/providers/LanguageSync';

SplashScreen.preventAutoHideAsync().catch(() => {});
installErrorReporting();

const queryClient = new QueryClient({
  // gcTime ≥ persister maxAge: önbellek çevrimdışı açılışta da ekranları doldurur (T14).
  defaultOptions: { queries: { staleTime: 60_000, retry: 1, gcTime: 1000 * 60 * 60 * 24 * 7, networkMode: 'offlineFirst' } },
});
const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: 'fc.query.v1', throttleTime: 2000 });
const persistOptions = { persister, maxAge: 1000 * 60 * 60 * 24 * 7, buster: '3' };

/** Ekran çizimindeki hatalar uygulamayı kapatmaz; kaydedilir ve tekrar dene sunulur. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    // Web: yeni sürüm yayınlanınca eski sayfanın istediği parça dosyası artık yok; bir kez yenile.
    if (Platform.OS === 'web' && /Loading (module|chunk)|dynamically imported module/i.test(error.message)) {
      const k = 'fc.chunkReload';
      const last = Number(sessionStorage.getItem(k) ?? 0);
      if (Date.now() - last > 60_000) {
        sessionStorage.setItem(k, String(Date.now()));
        window.location.reload();
        return;
      }
    }
    void reportError(error);
    SplashScreen.hideAsync().catch(() => {});
  }, [error]);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14, backgroundColor: '#FBF7F4' }}>
      <Text style={{ fontSize: 40 }}>🌙</Text>
      <Text style={{ fontSize: 17, fontWeight: '800', color: '#1B1F32', textAlign: 'center' }}>Bir şeyler ters gitti / Something went wrong</Text>
      <Text selectable style={{ fontSize: 13.5, color: '#6B6F82', textAlign: 'center' }}>{error.message}</Text>
      <Pressable accessibilityRole="button" onPress={retry} style={{ backgroundColor: '#C8455F', paddingHorizontal: 22, paddingVertical: 12, borderRadius: 14 }}>
        <Text style={{ color: '#fff', fontWeight: '800' }}>Tekrar dene / Try again</Text>
      </Pressable>
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const ready = fontsLoaded || Boolean(fontError);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
        <AuthProvider>
          <LanguageSync />
          <NotificationSync />
          <OutboxSync />
          <PurchasesSync />
          <VersionGate />
          <ScreenTracker />
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen
              name="day/[date]"
              options={{ presentation: 'formSheet', sheetAllowedDetents: [0.6, 0.95], sheetGrabberVisible: true, sheetCornerRadius: 24 }}
            />
            <Stack.Screen name="log/[date]" options={{ presentation: 'fullScreenModal' }} />
            <Stack.Screen name="story/[id]" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
            <Stack.Screen name="article/[id]" options={{ presentation: 'modal' }} />
            <Stack.Screen name="luna" options={{ presentation: 'fullScreenModal' }} />
            <Stack.Screen name="paywall" options={{ presentation: 'fullScreenModal', gestureEnabled: true }} />
          </Stack>
          <AppLock />
          <EntitlementRefresher />
        </AuthProvider>
      </PersistQueryClientProvider>
    </SafeAreaProvider>
  );
}
