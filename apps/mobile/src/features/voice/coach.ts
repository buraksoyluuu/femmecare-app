import AsyncStorage from '@react-native-async-storage/async-storage';
import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useCallback, useEffect, useMemo, useRef } from 'react';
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
  const seq = useRef(0);

  useEffect(() => {
    if (!modeSet) {
      modeSet = true;
      void setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers', shouldPlayInBackground: false }).catch(() => undefined);
    }
    const map: Partial<Record<ClipKey, AudioPlayer>> = {};
    for (const k of Object.keys(CLIPS[lang]) as ClipKey[]) {
      try {
        const p = createAudioPlayer(CLIPS[lang][k]);
        // Klip bitince başa sar: iOS'ta sonuna gelmiş oynatıcıda play() sessiz kalıyordu (2. turdan sonra sayılar atlanıyordu).
        p.addListener('playbackStatusUpdate', (st) => {
          if (st.didJustFinish) {
            try {
              p.pause();
              void p.seekTo(0).catch(() => undefined);
            } catch {
              // yok say
            }
          }
        });
        map[k] = p;
      } catch {
        // ses yüklenemezse sessizce devam
      }
    }
    players.current = map;
    return () => {
      seq.current += 1;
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
      const id = ++seq.current;
      try {
        if (current.current && current.current !== p) current.current.pause();
        current.current = p;
        // Önce başa sar, sarma bitince çal; araya yeni klip girdiyse eskisini çalma.
        void p
          .seekTo(0)
          .catch(() => undefined)
          .then(() => {
            if (seq.current !== id) return;
            try {
              p.play();
            } catch {
              // oynatma hatası egzersizi durdurmasın
            }
          });
      } catch {
        // oynatma hatası egzersizi durdurmasın
      }
    },
    [enabled],
  );

  const stop = useCallback(() => {
    seq.current += 1;
    try {
      current.current?.pause();
    } catch {
      // yok say
    }
  }, []);

  // Kararlı nesne: ekranlar `useEffect(() => () => coach.stop(), [coach])` kullanıyor; her render'da yeni nesne dönerse
  // her yeniden çizimde stop() çağrılıp çalan klip kesiliyordu (nefes/serinleme ekranlarında ses bozuluyordu).
  return useMemo(() => ({ say, stop, enabled }), [say, stop, enabled]);
}

/**
 * Ekranla birebir: fazın ilk saniyesinde faz adı ("Nefes al"), sonraki her saniyede ekrandaki sayı (3, 2, 1).
 * Ekran her saniye kalan süreyi gösterir (showCount). Klipler <1 sn olduğu için birbirini kesmez.
 */
export function cueFor(phaseKey: ClipKey, left: number, total: number): ClipKey | null {
  if (left === total) return phaseKey;
  if (left < 1 || left > 10) return null;
  return `n${left}` as ClipKey;
}

/** Ekranda sayı gösterilsin mi: faz adı zaten başlıkta yazdığı için sayı her saniye görünür (boş "·" yok). */
export const showCount = (left: number, total: number) => left > 0 && left <= total;
