import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { LogInput } from '@/features/cycle/api';

/**
 * T14 çevrimdışı kayıt: kaydedilemeyen günlük kayıtlar gün başına tek kayıt olarak kuyrukta tutulur
 * (aynı güne yeni kayıt eskisinin yerine geçer — sunucudaki upsert ile aynı anlam).
 */
type OutboxState = {
  logs: Record<string, LogInput & { queuedAt: number; userId: string }>;
  enqueue: (input: LogInput, userId: string) => void;
  remove: (date: string, queuedAt: number) => void;
  clear: () => void;
};

export const useOutbox = create<OutboxState>()(
  persist(
    (set) => ({
      logs: {},
      enqueue: (input, userId) => set((s) => ({ logs: { ...s.logs, [input.date]: { ...input, queuedAt: Date.now(), userId } } })),
      // Gönderim sırasında aynı gün yeniden kaydedildiyse yeni kayıt silinmesin.
      remove: (date, queuedAt) =>
        set((s) => {
          if (s.logs[date]?.queuedAt !== queuedAt) return s;
          const { [date]: _drop, ...rest } = s.logs;
          return { logs: rest };
        }),
      clear: () => set({ logs: {} }),
    }),
    { name: 'fc.outbox.v1', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

/** Ağ hatası mı (çevrimdışı / zaman aşımı), yoksa sunucunun reddi mi? Yalnızca ağ hataları kuyruğa alınır. */
export function isNetworkError(e: unknown): boolean {
  if (!e) return false;
  if (e instanceof TypeError) return true;
  const msg = String((e as { message?: string }).message ?? e).toLowerCase();
  return /network request failed|failed to fetch|network error|timeout|offline|load failed/.test(msg);
}
