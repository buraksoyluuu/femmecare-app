import { lmpFromMethod, toISODate } from '../model';

const d = (s: string) => new Date(s + 'T12:00:00');
describe('madde 7: gebelik tarih yöntemleri → SAT', () => {
  it('doğum tarihi − 280', () => expect(toISODate(lmpFromMethod({ method: 'edd', date: d('2027-05-13') }))).toBe('2026-08-06'));
  it('ultrason tarihi − ölçülen hafta', () => expect(toISODate(lmpFromMethod({ method: 'ultrasound', date: d('2026-12-10'), weeks: 18, days: 0 }))).toBe('2026-08-06'));
  it('tüp bebek 5. gün: transfer − 19', () => expect(toISODate(lmpFromMethod({ method: 'ivf', date: d('2026-08-25'), embryoDay: 5 }))).toBe('2026-08-06'));
  it('tüp bebek 3. gün: transfer − 17', () => expect(toISODate(lmpFromMethod({ method: 'ivf', date: d('2026-08-23'), embryoDay: 3 }))).toBe('2026-08-06'));
});
