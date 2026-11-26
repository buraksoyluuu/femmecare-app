import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';

import { BIRTH_KEY } from './endPregnancy';

export type BirthRecord = { date: string; baby: string | null };

/** G2 doğum kaydı (yalnızca cihazda). */
export function useBirthRecord() {
  return useQuery({
    queryKey: ['local', 'birth'],
    queryFn: async (): Promise<BirthRecord | null> => {
      const raw = await AsyncStorage.getItem(BIRTH_KEY);
      return raw ? (JSON.parse(raw) as BirthRecord) : null;
    },
    staleTime: Infinity,
  });
}
