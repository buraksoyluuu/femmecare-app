import { create } from 'zustand';

/**
 * Seri kutlaması kayıt ekranı kapandıktan SONRA sekmelerde gösterilir (kayıt ekranının üstüne binmesin).
 */
type CelebrateState = {
  info: { streak: number; badges: string[] } | null;
  show: (info: { streak: number; badges: string[] }) => void;
  clear: () => void;
};

export const useCelebrate = create<CelebrateState>((set) => ({
  info: null,
  show: (info) => set({ info }),
  clear: () => set({ info: null }),
}));
