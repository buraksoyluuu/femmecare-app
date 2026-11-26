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
 * Egzersizler için sesli koç: önceden kaydedilmiş doğal sesli klipleri (OpenAI TTS, scripts/voice) çalar.
 * Diğer sesleri kısar (duck), sessiz modda da çalar. Sayılar, çalmakta olan bir klibi asla kesmez (atlanır);
 * yalnızca yeni faz komutu öncekinin yerini alır.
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
        const busy = current.current?.playing ?? false;
        if (busy && isNumber(key)) return;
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

const isNumber = (k: ClipKey) => /^n\d+$/.test(k);

/**
 * Faz başında faz adını söyler ("Nefes al"), ardından fazın son 3 saniyesini sakin bir geri sayımla verir (3-2-1).
 * Geri sayım, faz komutu bitsin diye fazın en az 2. saniyesinden sonra başlar; kısa fazlarda yalnızca komut söylenir.
 */
export function cueFor(phaseKey: ClipKey, left: number, total: number): ClipKey | null {
  if (left === total) return phaseKey;
  if (left < 1 || left > 3) return null;
  if (total - left < 2) return null;
  return `n${left}` as ClipKey;
}
