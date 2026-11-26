import en from '@/i18n/locales/en.json';
import tr from '@/i18n/locales/tr.json';

import { HORIZON_DAYS, planNotifications, type PlanInput } from '../plan';

const now = new Date(2026, 9, 17, 10, 0); // 17 Ekim 2026 10:00
const base: PlanInput = {
  enabled: true,
  mode: 'cycle',
  slot: 'morning',
  leadDays: 2,
  periods: [{ start: '2026-10-14', end: '2026-10-17' }],
  settings: { cycleLength: 28, periodLength: 5, regularity: 'regular' },
  pregnancyLmp: null,
  now,
  muted: ['streak'],
};

describe('bildirim planı', () => {
  it('kapalıysa hiçbir şey planlanmaz', () => {
    expect(planNotifications({ ...base, enabled: false })).toEqual([]);
  });

  it('regl 2 gün önce sabah 09:00 ve regl günü', () => {
    const plan = planNotifications(base);
    const soon = plan.find((n) => n.key === 'periodSoon')!;
    expect(soon).toMatchObject({ id: 'period-2026-11-11', params: { n: 2 } });
    expect(soon.at).toEqual(new Date(2026, 10, 9, 9, 0));
    expect(plan.find((n) => n.key === 'periodToday')?.at).toEqual(new Date(2026, 10, 11, 9, 0));
  });

  it('akşam seçilince 20:00', () => {
    const plan = planNotifications({ ...base, slot: 'evening' });
    expect(plan.find((n) => n.key === 'periodSoon')!.at.getHours()).toBe(20);
  });

  it('hamile kalmak modunda doğurgan pencere ve yumurtlama da var', () => {
    const keys = planNotifications({ ...base, mode: 'ttc' }).map((n) => n.key);
    expect(keys).toEqual(expect.arrayContaining(['fertileTomorrow', 'ovulationToday', 'periodSoon']));
  });

  it('geçmiş ve ufuk dışı bildirim planlanmaz', () => {
    const plan = planNotifications({ ...base, mode: 'ttc' });
    const limit = new Date(now.getTime() + HORIZON_DAYS * 864e5);
    for (const n of plan) {
      expect(n.at > now).toBe(true);
      expect(n.at <= limit).toBe(true);
    }
  });

  it('kayıt yoksa "son reglini işaretle" hatırlatması', () => {
    const plan = planNotifications({ ...base, periods: [] });
    expect(plan.map((n) => n.key)).toEqual(['markPeriod', 'markPeriod']);
  });

  it('gebelikte yeni haftanın ilk günü seçilen saatte, hafta + meyveyle (FR5)', () => {
    const plan = planNotifications({ ...base, mode: 'pregnancy', pregnancyLmp: '2026-09-01' });
    expect(plan.length).toBeGreaterThan(0);
    for (const n of plan) {
      expect(n.at.getDay()).toBe(2); // SAT salı → her hafta salı başlar
      expect(n.at.getHours()).toBe(9);
    }
    // 19 Ekim: SAT'tan 48 gün (6. hafta) → 20 Ekim 7. hafta başlar
    expect(plan[0].params).toEqual({ week: 7, fruit: 'blueberry' });
    expect(plan[0].deeplink).toBe('/tools/week/7');
  });

  it('perimenopozda 14 günlük günlük kontrol', () => {
    expect(planNotifications({ ...base, mode: 'perimenopause' })).toHaveLength(14);
  });

  it('PMS ve gecikme bildirimleri planlanır', () => {
    const keys = planNotifications(base).map((n) => n.key);
    expect(keys).toEqual(expect.arrayContaining(['pms', 'late']));
  });

  it('NT5: kapatılan tür planlanmaz', () => {
    const keys = planNotifications({ ...base, muted: ['streak', 'periodSoon', 'pms'] }).map((n) => n.key);
    expect(keys).not.toContain('periodSoon');
    expect(keys).not.toContain('pms');
  });

  it('NT3: gizli modda hepsi gizli; doğurgan günler her zaman gizli', () => {
    expect(planNotifications({ ...base, private: true }).every((n) => n.private)).toBe(true);
    const ttc = planNotifications({ ...base, mode: 'ttc' });
    expect(ttc.filter((n) => n.key === 'fertileTomorrow').every((n) => n.private)).toBe(true);
    expect(ttc.find((n) => n.key === 'periodSoon')?.private).toBe(false);
  });

  it('NT4: regl günü eylemli kategoriyle gelir', () => {
    expect(planNotifications(base).find((n) => n.key === 'periodToday')?.category).toBe('periodStart');
  });

  it('LW5: seri hatırlatması 20:30, bugün kayıt varsa yarından', () => {
    const s1 = planNotifications({ ...base, muted: [] }).filter((n) => n.key === 'streak');
    expect(s1[0].at).toEqual(new Date(2026, 9, 17, 20, 30));
    const s2 = planNotifications({ ...base, muted: [], loggedToday: true }).filter((n) => n.key === 'streak');
    expect(s2[0].at).toEqual(new Date(2026, 9, 18, 20, 30));
  });

  it('günde en fazla 3 bildirim (randevu hariç)', () => {
    const plan = planNotifications({ ...base, mode: 'ttc', muted: [] });
    const per = new Map<string, number>();
    plan.forEach((n) => per.set(n.at.toDateString(), (per.get(n.at.toDateString()) ?? 0) + 1));
    expect(Math.max(...per.values())).toBeLessThanOrEqual(3);
  });

  it('kimlikler tekil (yeniden planlamada çakışma olmaz)', () => {
    const ids = planNotifications({ ...base, mode: 'ttc' }).map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('tüm bildirim metinleri her iki dilde var', () => {
    const get = (o: unknown, p: string) => p.split('.').reduce<unknown>((x, k) => (x as Record<string, unknown>)?.[k], o);
    const keys = new Set(
      [{ ...base, muted: [] }, { ...base, mode: 'ttc' as const }, { ...base, periods: [] }, { ...base, mode: 'pregnancy' as const, pregnancyLmp: '2026-09-01' }, { ...base, mode: 'perimenopause' as const }]
        .flatMap((i) => planNotifications(i))
        .map((n) => n.key),
    );
    for (const k of keys) for (const f of ['title', 'body']) {
      expect(typeof get(tr, `notif.${k}.${f}`)).toBe('string');
      expect(typeof get(en, `notif.${k}.${f}`)).toBe('string');
    }
  });
});
