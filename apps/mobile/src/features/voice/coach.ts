import AsyncStorage from '@react-native-async-storage/async-storage';
import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { CLIPS, type ClipKey } from './clips';

/** Sesli rehberlik tercihi (cihazda). Varsayılan açık. */
export const useVoicePref = create<{ enabled: boolean; toggle: () => void }>()(
  persist((set, get) => ({ enabled: true, toggle: () => set({ enabled: !get().enabled }) }), {
    name: 'fc.voice.v1',
    storage: createJSONStorage(() => AsyncStorage),
  }),
);

let modeSet = false;

/**
 * Egzersizler için sesli koç: önceden üretilmiş doğal kadın sesi kliplerini çalar (EN: Kokoro af_heart, TR: Chatterbox, aynı tını).
 * Diğer sesleri kısar (duck), sessiz modda da çalar. Yeni klip öncekinin yerini alır.
 */
export function useVoiceCoach() {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'tr' ? 'tr' : 'en';
  const enabled = useVoicePref((s) => s.enabled);
  const players = useRef<Partial<Record<ClipKey, AudioPlayer>>>({});
  const current = useRef<AudioPlayer | null>(null);

  useEffect(() => {
    if (!modeSet) {
      modeSet = true;
      void setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers', shouldPlayInBackground: false }).catch(() => undefined);
    }
    const map: Partial<Record<ClipKey, AudioPlayer>> = {};
    for (const k of Object.keys(CLIPS[lang]) as ClipKey[]) {
      try {
        map[k] = createAudioPlayer(CLIPS[lang][k]);
      } catch {
        // ses yüklenemezse sessizce devam
      }
    }
    players.current = map;
    return () => {
      for (const p of Object.values(map)) p?.remove();
      players.current = {};
      current.current = null;
    };
  }, [lang]);

  const say = useCallback(
    (key: ClipKey) => {
      if (!enabled) return;
      const p = players.current[key];
      if (!p) return;
      try {
        if (current.current && current.current !== p) current.current.pause();
        void p.seekTo(0);
        p.play();
        current.current = p;
      } catch {
        // oynatma hatası egzersizi durdurmasın
      }
    },
    [enabled],
  );

  const stop = useCallback(() => {
    try {
      current.current?.pause();
    } catch {
      // yok say
    }
  }, []);

  return { say, stop, enabled };
}

/**
 * Ekranla birebir: fazın ilk saniyesinde faz adı ("Nefes al"), sonraki her saniyede ekrandaki sayı (3, 2, 1).
 * Ekran da ilk saniyede sayı yerine faz adını gösterir (showCount). Klipler <1 sn olduğu için birbirini kesmez.
 */
export function cueFor(phaseKey: ClipKey, left: number, total: number): ClipKey | null {
  if (left === total) return phaseKey;
  if (left < 1 || left > 10) return null;
  return `n${left}` as ClipKey;
}

/** Ekranda sayı gösterilsin mi: fazın ilk saniyesinde faz adı okunur, sayı gösterilmez. */
export const showCount = (left: number, total: number) => left < total;
