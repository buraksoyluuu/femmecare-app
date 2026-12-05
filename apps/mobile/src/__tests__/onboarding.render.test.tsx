import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render as rtlRender } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import '@/i18n';

const mockParams: { step?: string } = {};
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => mockParams,
  Redirect: () => null,
  Link: () => null,
}));

import { STEP_IDS } from '@/features/onboarding/flow';
import { useOnboarding } from '@/features/onboarding/store';

const qc = new QueryClient();
const render = (ui: ReactElement) => rtlRender(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);

const Screens = {
  step: require('@/app/onboarding/[step]').default,
  index: require('@/app/onboarding/index').default,
  intro: require('@/app/onboarding/intro').default,
  consent: require('@/app/onboarding/consent').default,
  preparing: require('@/app/onboarding/preparing').default,
  plan: require('@/app/onboarding/plan').default,
};

/**
 * Build 2/4 çökmesi: zustand persist set'i Promise döndürüyor; useEffect(() => visit(step)) temizleyici olarak
 * Promise verince üretimde adım değişirken "destroy is not a function" ile uygulama kapanıyordu.
 */
describe('onboarding screens render (each mode)', () => {
  let spy: jest.SpyInstance;
  beforeEach(() => {
    spy = jest.spyOn(console, 'error');
  });
  afterEach(() => {
    const bad = spy.mock.calls.filter((c) => String(c[0]).includes('must not return anything'));
    spy.mockRestore();
    expect(bad).toHaveLength(0);
  });

  for (const mode of ['cycle', 'ttc', 'pregnancy', 'perimenopause'] as const) {
    it(`renders all steps for ${mode}`, async () => {
      useOnboarding.setState((s) => ({ ...s, answers: { ...s.answers, mode } }));
      for (const step of STEP_IDS) {
        mockParams.step = step;
        const r = await render(<Screens.step />);
        await r.unmount();
      }
      for (const k of ['index', 'intro', 'consent', 'preparing', 'plan'] as const) {
        const S = Screens[k];
        const r = await render(<S />);
        await r.unmount();
      }
    });
  }
});
