import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** PM6 günlük araç hatırlatıcıları (yerel bildirim; misafirde de çalışır). */
export type PeriReminders = { morning: boolean; evening: boolean; water: boolean; weekly: boolean };
export const PERI_REMINDER_DEFAULTS: PeriReminders = { morning: true, evening: true, water: false, weekly: true };
export const PERI_TIMES = { morning: 8, evening: 21, waterFrom: 10, waterTo: 20, waterEvery: 2, weeklyDay: 0, weeklyHour: 19 } as const;

export const usePeriReminders = create<PeriReminders & { widgetIconOnly: boolean; set: (k: keyof PeriReminders | 'widgetIconOnly', v: boolean) => void }>()(
  persist(
    (set) => ({ ...PERI_REMINDER_DEFAULTS, widgetIconOnly: false, set: (k, v) => set({ [k]: v } as Partial<PeriReminders>) }),
    { name: 'fc.periReminders.v1', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
