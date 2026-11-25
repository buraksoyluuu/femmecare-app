import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** S10 içerik tercihleri: gizlenen kategoriler + bir kez onaylanan hassas içerikler (cihazda). */
type S = {
  hiddenCats: string[];
  allowed: string[];
  hide: (cat: string) => void;
  allow: (id: string) => void;
  unhide: (cat: string) => void;
};

export const useContentPrefs = create<S>()(
  persist(
    (set, get) => ({
      hiddenCats: [],
      allowed: [],
      hide: (cat) => set({ hiddenCats: [...new Set([...get().hiddenCats, cat])] }),
      unhide: (cat) => set({ hiddenCats: get().hiddenCats.filter((c) => c !== cat) }),
      allow: (id) => set({ allowed: [...new Set([...get().allowed, id])].slice(-200) }),
    }),
    { name: 'fc.content.v1', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
