import { pdfFileName } from '../fileName';

test('okunur PDF adı', () => {
  expect(pdfFileName('tr', new Date(2026, 11, 8))).toBe('FemmeCare-Dongu-Karnesi-Aralik-2026.pdf');
  expect(pdfFileName('en', new Date(2026, 0, 2))).toBe('FemmeCare-Cycle-Report-January-2026.pdf');
});
