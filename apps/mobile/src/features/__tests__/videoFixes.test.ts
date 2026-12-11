import { cycleDayInfo, cycleStats } from '@/features/cycle/calendar';
import { predictNext } from '@/features/cycle/predict';
import { personalSuggestions } from '@/features/luna/suggest';
import { periodConflict } from '@/features/onboarding/merge';
import { parseISODate, toISODate } from '@/features/onboarding/model';
import { buildReport } from '@/features/report/model';
import { contractionStats } from '@/features/tools/pregnancy';
import { showCount } from '@/features/voice/coach';

const P = (start: string, end?: string) => ({ start, end: end ?? start });

describe('video bulguları (11 Ara)', () => {
  it('15 günden kısa döngü ortalamaya ve grafiğe girmez, şüpheli olarak işaretlenir', () => {
    const s = cycleStats([P('2026-08-31'), P('2026-09-30'), P('2026-11-02'), P('2026-11-25'), P('2026-12-01')]);
    expect(s.cycleLengths.map((c) => c.days)).toEqual([30, 33, 23]);
    expect(s.suspect).toEqual([{ start: '2026-11-25', days: 6 }]);
    expect(s.avgCycle).toBe(29);
  });

  it('faz ile doğurganlık aynı yumurtlama gününü kullanır', () => {
    const periods = [P('2026-12-01', '2026-12-05')];
    for (const len of [23, 28, 32]) {
      const p = predictNext({ lastPeriodStart: '2026-12-01', cycleLength: len, periodLength: 5, regularity: 'regular' }, parseISODate('2026-12-02'));
      if (p.kind === 'none') throw new Error('none');
      const ovu = toISODate(p.ovulation);
      expect(cycleDayInfo(ovu, periods, len)?.phase).toBe('ovulation');
    }
  });

  it('birleşmede yakın son regl çakışması bulunur', () => {
    expect(periodConflict(['2026-11-02', '2026-12-01'], '2026-11-25')).toBe('2026-12-01');
    expect(periodConflict(['2026-10-01'], '2026-11-25')).toBeNull();
    expect(periodConflict(['2026-11-25'], '2026-11-25')).toBeNull();
  });

  it('20 sn altı kasılmalar sayılmaz', () => {
    const now = Date.parse('2026-12-11T12:00:00Z');
    const at = (m: number, sec: number) => ({ started_at: new Date(now - m * 60_000).toISOString(), ended_at: new Date(now - m * 60_000 + sec * 1000).toISOString() });
    expect(contractionStats([at(10, 4), at(8, 6), at(5, 45)], now).count).toBe(1);
  });

  it('sayaç her saniye sayı gösterir', () => {
    expect([4, 1, 0].map((l) => showCount(l, 4))).toEqual([true, true, false]);
  });

  it('gebelikte genel kramp önerisi yok, kırmızı bayrak sorusu var', () => {
    const qs = personalSuggestions({ mode: 'pregnancy', pregWeek: 8, recent: [] }).map((s) => s.q);
    expect(qs).toContain('pregPain');
    expect(qs).not.toContain('painRelief');
    expect(qs).not.toContain('magnesium');
  });

  it('karnede kısa döngü işaretli ve ortalama dışı', () => {
    const r = buildReport([P('2026-09-30'), P('2026-11-02'), P('2026-11-25'), P('2026-12-01')], [], 6);
    expect(r.cycles.find((c) => c.start === '2026-11-25')?.suspect).toBe(true);
    expect(r.avgCycle).toBe(28); // 33 ve 23; 6 günlük hariç
  });
});
