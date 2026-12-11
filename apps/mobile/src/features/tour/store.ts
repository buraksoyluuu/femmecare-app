import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

export const TOUR_KEY = 'fc.tour.v1';
export const TOUR_STEPS = ['log', 'stories', 'luna'] as const;
export type TourStep = (typeof TOUR_STEPS)[number] | 'wardrobe';
export type Rect = { x: number; y: number; w: number; h: number };

type TourState = {
  open: boolean;
  rects: Partial<Record<TourStep, Rect>>;
  measurers: Partial<Record<TourStep, () => void>>;
  setRect: (id: TourStep, r: Rect) => void;
  register: (id: TourStep, m: () => void) => () => void;
  start: () => void;
  finish: () => void;
};

/** B-17: tur durumu + hedef öğelerin ekran konumları (spot ışığı için). */
export const useTour = create<TourState>((set, get) => ({
  open: false,
  rects: {},
  measurers: {},
  setRect: (id, r) => set((s) => ({ rects: { ...s.rects, [id]: r } })),
  register: (id, m) => {
    set((s) => ({ measurers: { ...s.measurers, [id]: m } }));
    return () =>
      set((s) => {
        if (s.measurers[id] !== m) return s; // aynı hedef başka sekmede yeniden kaydolduysa dokunma
        const { [id]: _, ...rest } = s.measurers;
        const { [id]: __, ...rects } = s.rects;
        return { measurers: rest, rects };
      });
  },
  start: () => {
    Object.values(get().measurers).forEach((m) => m?.());
    set({ open: true });
  },
  finish: () => {
    set({ open: false });
    AsyncStorage.setItem(TOUR_KEY, '1').catch(() => undefined);
  },
}));

/** B-53: "İpuçlarını yeniden göster" — bir sonraki Bugün açılışında tur baştan. */
export async function replayTour() {
  await AsyncStorage.removeItem(TOUR_KEY).catch(() => undefined);
  useTour.setState({ open: false });
}

/** Spot kartı hedefin altına mı üstüne mi? Hedef ekranın alt yarısındaysa üstüne. */
export function cardPlacement(r: Rect | undefined, screenH: number): 'above' | 'below' | 'bottom' {
  if (!r || r.h <= 0) return 'bottom';
  return r.y + r.h / 2 > screenH / 2 ? 'above' : 'below';
}
