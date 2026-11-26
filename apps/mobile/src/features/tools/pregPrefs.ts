import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { CompareTheme } from './weeks';

/** FR2 karşılaştırma teması ve A2 haftalık yapılacaklar işaretleri (cihazda saklanır). */
type S = {
  theme: CompareTheme;
  done: Record<string, true>;
  setTheme: (t: CompareTheme) => void;
  toggle: (key: string) => void;
};

export const usePregPrefs = create<S>()(
  persist(
    (set, get) => ({
      theme: 'fruit',
      done: {},
      setTheme: (theme) => set({ theme }),
      toggle: (key) => {
        const done = { ...get().done };
        if (done[key]) delete done[key];
        else done[key] = true;
        set({ done });
      },
    }),
    { name: 'fc.preg.v1', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
