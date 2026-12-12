import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Platform, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/fc/Button';
import { Luna } from '@/components/fc/Luna';
import { fonts, palette } from '@/theme/tokens';

import { authenticate, loadAppLock, RELOCK_AFTER_MS, useAppLock } from './lockStore';

/** Kilit perdesi: açılışta ve arka plandan 30 sn sonra dönüşte; doğrulayınca kalkar. */
export function AppLock() {
  const { t } = useTranslation();
  const { enabled, locked, set } = useAppLock();
  const bgAt = useRef<number | null>(null);
  const prompting = useRef(false);

  useEffect(() => {
    void loadAppLock();
  }, []);

  const promptEndedAt = useRef(0);

  const unlock = async () => {
    if (prompting.current) return;
    prompting.current = true;
    bgAt.current = null;
    const ok = await authenticate(t('appLock.prompt'), t('common.cancel'));
    prompting.current = false;
    promptEndedAt.current = Date.now();
    bgAt.current = null;
    if (ok) set({ locked: false });
  };

  useEffect(() => {
    if (locked) void unlock();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locked]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = AppState.addEventListener('change', (s) => {
      if (!useAppLock.getState().enabled) return;
      // Face ID / cihaz kodu penceresi uygulamayı inactive (bazen background) yapar: bu geçişler sayılmaz.
      if (prompting.current || Date.now() - promptEndedAt.current < 2000) return;
      if (s === 'background') bgAt.current = Date.now();
      if (s === 'active') {
        const away = bgAt.current;
        // Zaman damgası bir kez tüketilir (eskiden sıfırlanmadığı için doğrulama sonrası her "active" yeniden kilitliyordu → döngü).
        bgAt.current = null;
        if (away && Date.now() - away > RELOCK_AFTER_MS && !useAppLock.getState().locked) set({ locked: true });
      }
    });
    return () => sub.remove();
  }, [set]);

  if (!enabled || !locked) return null;
  return (
    <View style={styles.cover} accessibilityViewIsModal>
      <Luna size={110} look="luteal" />
      <Text style={styles.title}>{t('appLock.title')}</Text>
      <Text style={styles.body}>{t('appLock.body')}</Text>
      <Button label={t('appLock.unlock')} onPress={() => void unlock()} />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999, elevation: 999, backgroundColor: palette.sand, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 14 },
  title: { fontFamily: fonts.extrabold, fontSize: 22, color: palette.ink800 },
  body: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: palette.ink600, textAlign: 'center', marginBottom: 8 },
});
