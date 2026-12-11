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
jest.mock('@/features/tools/FruitArt', () => ({ FruitArt: () => null }));
jest.mock('@expo/vector-icons', () => ({ Feather: () => null, MaterialCommunityIcons: () => null }));
jest.mock('@/widgets/sync', () => ({ syncHotFlashWidget: jest.fn() }));

const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
afterAll(() => qc.clear());
const render = (ui: ReactElement) => rtlRender(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);

/** Gebelik/perimenopoz ana kartları çökmeden çizilir (sim e2e'de boş ekran araştırması). */
// macOS CI yavaş: ilk render modül yüklemesiyle 5 sn'yi aşabiliyor.
jest.setTimeout(30000);

describe('mod ana ekranları', () => {
  it('gebelik 12. hafta', async () => {
    const { PregnancyHome } = require('@/features/home/PregnancyHome');
    const lmp = new Date(Date.now() - 84 * 86400000).toISOString().slice(0, 10);
    const r = await render(<PregnancyHome lmp={lmp} lunaSays="Merhaba" />);
    expect(r.getByText(/Tekme sayacı|Kick counter/)).toBeTruthy();
  });
  it('gebelik 30. hafta', async () => {
    const { PregnancyHome } = require('@/features/home/PregnancyHome');
    const lmp = new Date(Date.now() - 210 * 86400000).toISOString().slice(0, 10);
    await render(<PregnancyHome lmp={lmp} lunaSays={null} />);
  });
  it('perimenopoz', async () => {
    const { PeriHome } = require('@/features/home/PeriHome');
    const r = await render(<PeriHome lastPeriodStart={null} lunaSays="Merhaba" />);
    expect(r.getByText(/sakin geçiyor|calm day/)).toBeTruthy();
  });
});
