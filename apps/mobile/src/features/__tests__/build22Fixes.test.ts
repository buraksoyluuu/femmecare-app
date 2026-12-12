import { buildReport } from '@/features/report/model';
import { personalSuggestions } from '@/features/luna/suggest';
import { laterPeriod } from '@/features/pregnancy/PregnancyDateForm';
import { packDates } from '@/features/tools/poster';
import { sleepGreeting } from '@/features/tools/PeriQuick';


const P = (start: string, end?: string) => ({ start, end: end ?? start });

describe('build 22 video bulguları', () => {
  it('karnede testler/ilaçlar belirti sayılmaz', () => {
    const r = buildReport(
      [P('2026-11-16', '2026-11-20')],
      [{ log_date: '2026-12-01', flow: null, entries: { cramp: 1, 'test.ovulation': 1, 'med.painkiller': 1, 'discharge.eggWhite': 1 } } as never],
      6,
    );
    const ids = r.topSymptoms.map((s) => s.id);
    expect(ids).toContain('cramp');
    expect(ids.some((id) => /^(test|med|discharge)\./.test(id))).toBe(false);
  });

  it('perimenopozda "regl öncesi" soruları yerine perimenopoz soruları', () => {
    const qs = personalSuggestions({ mode: 'perimenopause', recent: ['cramp', 'bloating', 'fatigue', 'acne'] }).map((s) => s.q);
    expect(qs).toEqual(expect.arrayContaining(['periPain', 'periBloating', 'periFatigue', 'periSkin']));
    expect(qs).not.toEqual(expect.arrayContaining(['cramp', 'bloating', 'acne', 'painRelief']));
  });

  it('TTC luteal fazda gebelik testi sorusu önerilir', () => {
    const qs = personalSuggestions({ mode: 'ttc', phase: 'luteal', cycleDay: 27, recent: ['cramp'] }).map((s) => s.q);
    expect(qs).toEqual(expect.arrayContaining(['ttcTest', 'ttcCramp']));
  });

  it('gebelik tarihi sonrasında regl kaydı varsa çelişki bulunur', () => {
    expect(laterPeriod(['2026-11-16'], '2026-10-01')).toBe('2026-11-16');
    expect(laterPeriod(['2026-11-16'], '2026-11-16')).toBeNull();
  });

  it('ilk kontrol 8. hafta geçse de 14. haftaya kadar önerilir', () => {
    const list = packDates('2026-10-01', new Date('2026-12-12T00:30:00'));
    expect(list[0].key).toBe('firstVisit');
    expect(list[0].at.getHours()).toBe(10);
    expect(packDates('2026-08-01', new Date('2026-12-12T00:30:00')).some((a) => a.key === 'firstVisit')).toBe(false);
  });

  it('uyku kartı saate göre selamlar (02:45 "dün gece" demez)', () => {
    const t = (k: string) => k;
    expect(sleepGreeting(2, t)).toContain('titleNight');
    expect(sleepGreeting(8, t)).toContain('morning.title');
    expect(sleepGreeting(20, t)).toContain('titleLater');
  });
});
