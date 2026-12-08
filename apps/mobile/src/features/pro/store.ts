import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { PaywallHistory } from './rules';

type S = PaywallHistory & {
  installedAt: number;
  ads: { day: string; count: number };
  inter: { day: string; count: number; lastAt: number };
  set: (p: Partial<S>) => void;
};

export const useProStore = create<S>()(
  persist(
    (set) => ({
      shown: [],
      dismissStreak: 0,
      lastDismissAt: null,
      installedAt: Date.now(),
      ads: { day: '', count: 0 },
      inter: { day: '', count: 0, lastAt: 0 },
      set: (p) => set(p),
    }),
    { name: 'fc.pro.v1', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
