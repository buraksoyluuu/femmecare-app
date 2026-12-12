import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { track } from '@/features/analytics';

import { applySkip, changeMode, type Answers, type Mode, type StepId } from './model';

/** Taslak cihazda 7 gün saklanır; açılışta kaldığı adımdan devam eder (OB-KURAL). */
export const DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type Consent = { kvkkRead: boolean; healthData: boolean; age18Plus: boolean };

type State = {
  answers: Answers;
  consent: Consent;
  lastStep: StepId | 'OB0' | 'OB1' | 'OB2' | null;
  updatedAt: number;
  set: (patch: Partial<Answers>) => void;
  setMode: (mode: Mode) => void;
  skip: (step: StepId) => void;
  setConsent: (patch: Partial<Consent>) => void;
  visit: (step: State['lastStep']) => void;
  reset: () => void;
};

const initial = {
  answers: {} as Answers,
  consent: { kvkkRead: false, healthData: false, age18Plus: false },
  lastStep: null,
  updatedAt: 0,
};

export const useOnboarding = create<State>()(
  persist(
    (set) => ({
      ...initial,
      set: (patch) => set((s) => ({ answers: { ...s.answers, ...patch }, updatedAt: Date.now() })),
      setMode: (mode) => set((s) => ({ answers: changeMode(s.answers, mode), updatedAt: Date.now() })),
      skip: (step) => set((s) => ({ answers: applySkip(step, s.answers), updatedAt: Date.now() })),
      setConsent: (patch) => set((s) => ({ consent: { ...s.consent, ...patch }, updatedAt: Date.now() })),
      visit: (lastStep) => {
        // Dönüşüm hunisi: yalnızca adım adı (cevap/sağlık verisi yok).
        if (lastStep) track('onboarding_step', { screen: String(lastStep) });
        set({ lastStep, updatedAt: Date.now() });
      },
      reset: () => set({ ...initial }),
    }),
    {
      name: 'onboarding-draft-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ answers, consent, lastStep, updatedAt }) => ({ answers, consent, lastStep, updatedAt }),
      merge: (persisted, current) => {
        const p = persisted as Partial<State> | undefined;
        if (!p?.updatedAt || Date.now() - p.updatedAt > DRAFT_TTL_MS) return current;
        return { ...current, ...p };
      },
    },
  ),
);

export const consentComplete = (c: Consent) => c.kvkkRead && c.healthData && c.age18Plus;
