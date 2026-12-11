import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render as rtlRender } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import '@/i18n';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), setParams: jest.fn() },
  useLocalSearchParams: () => ({}),
  useFocusEffect: () => undefined,
  Redirect: () => null,
  Link: () => null,
}));
jest.mock('@/lib/supabase', () => ({ supabase: { from: () => ({ select: () => ({ order: () => ({ limit: async () => ({ data: [], error: null }) }) }) }), auth: { getSession: async () => ({ data: { session: null } }) } } }));
jest.mock('@/widgets/sync', () => ({ syncHotFlashWidget: jest.fn() }));

const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const render = (ui: ReactElement) => rtlRender(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);

/** Gebelik/perimenopoz ana kartları çökmeden çizilir (sim e2e'de boş ekran araştırması). */
describe('mod ana ekranları', () => {
  it('gebelik 12. hafta', () => {
    const { PregnancyHome } = require('@/features/home/PregnancyHome');
    const lmp = new Date(Date.now() - 84 * 86400000).toISOString().slice(0, 10);
    const r = render(<PregnancyHome lmp={lmp} lunaSays="Merhaba" />);
    expect(r.getByText(/Tekme sayacı/)).toBeTruthy();
  });
  it('gebelik 30. hafta', () => {
    const { PregnancyHome } = require('@/features/home/PregnancyHome');
    const lmp = new Date(Date.now() - 210 * 86400000).toISOString().slice(0, 10);
    render(<PregnancyHome lmp={lmp} lunaSays={null} />);
  });
  it('perimenopoz', () => {
    const { PeriHome } = require('@/features/home/PeriHome');
    const r = render(<PeriHome lastPeriodStart={null} lunaSays="Merhaba" />);
    expect(r.getByText(/Bugün sakin geçiyor/)).toBeTruthy();
  });
});
