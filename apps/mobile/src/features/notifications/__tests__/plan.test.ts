import en from '@/i18n/locales/en.json';
import tr from '@/i18n/locales/tr.json';

import { DAILY_CAP, HORIZON_DAYS, NOTIF_TYPES, planNotifications, type PlanInput } from '../plan';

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
  muted: ['streak', 'exercise', 'tips'],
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

describe('PM6 perimenopoz araç hatırlatıcıları', () => {
  const { periToolPlan, planNotifications: plan } = jest.requireActual('@/features/notifications/plan') as typeof import('@/features/notifications/plan');
  const now = new Date(2026, 10, 26, 7, 0); // perşembe 07:00
  const input = (r: Partial<{ morning: boolean; evening: boolean; water: boolean; weekly: boolean }>) => ({
    enabled: true, mode: 'perimenopause' as const, slot: 'morning' as const, leadDays: 2, periods: [], settings: { cycleLength: 28, periodLength: 5, regularity: 'unsure' as const },
    pregnancyLmp: null, now, periReminders: { morning: false, evening: false, water: false, weekly: false, ...r },
  });
  it('sabah 08:00 ve akşam 21:00, 10 gün', () => {
    const p = periToolPlan(input({ morning: true, evening: true }));
    expect(p.filter((n) => n.key === 'periMorning')).toHaveLength(10);
    expect(p.find((n) => n.key === 'periMorning')!.at.getHours()).toBe(8);
    expect(p.find((n) => n.key === 'periEvening')!.at.getHours()).toBe(21);
    expect(p.find((n) => n.key === 'periMorning')!.deeplink).toBe('/(tabs)/today?morning=1');
  });
  it('su: 2 saatte bir 10–20, iki gün; haftalık pazar 19:00', () => {
    const p = periToolPlan(input({ water: true, weekly: true }));
    expect(p.filter((n) => n.key === 'water')).toHaveLength(12);
    const w = p.filter((n) => n.key === 'periWeekly');
    expect(w).toHaveLength(4);
    expect(w[0].at.getDay()).toBe(0);
    expect(w[0].at.getHours()).toBe(19);
  });
  it('hatırlatıcı tercihi varken eski günlük check-in planlanmaz ve günlük sınıra takılmaz', () => {
    const all = plan(input({ morning: true, evening: true, water: true }));
    expect(all.some((n) => n.key === 'periCheckin')).toBe(false);
    expect(all.filter((n) => n.key === 'water').length).toBe(12);
  });

  describe('etkileşim bildirimleri ve deeplink', () => {
    const all = { ...base, muted: [] as string[] };
    const ROUTES = /^\/(\(tabs\)\/(today|calendar|relief)(\?.*)?|log\/\d{4}-\d{2}-\d{2}|tools\/(week\/\d+|kegel|breathe|kicks|appointments|peri)|cycle-summary|rewards|luna|articles|story\/next)$/;

    it('her bildirimin bilinen bir ekrana deeplink\'i var', () => {
      for (const mode of ['cycle', 'ttc', 'perimenopause'] as const)
        for (const n of planNotifications({ ...all, mode })) expect(n.deeplink).toMatch(ROUTES);
      for (const n of planNotifications({ ...all, mode: 'pregnancy', pregnancyLmp: '2026-04-01' })) expect(n.deeplink).toMatch(ROUTES);
    });

    it('egzersiz daveti egzersiz ekranına, rapor döngü özetine, seri ödüllere gider', () => {
      const plan = planNotifications(all);
      expect(plan.find((n) => n.key === 'exerciseBreathe')?.deeplink).toBe('/tools/breathe');
      expect(plan.find((n) => n.key === 'exerciseKegel')?.deeplink).toBe('/tools/kegel');
      expect(plan.find((n) => n.key === 'cycleReport')?.deeplink).toBe('/cycle-summary');
      expect(plan.find((n) => n.key === 'streak')?.deeplink).toBe('/rewards');
    });

    it('gebelikte egzersiz kegel; 28. haftadan sonra hareket sayımı', () => {
      const plan = planNotifications({ ...all, mode: 'pregnancy', pregnancyLmp: '2026-04-01' });
      expect(plan.some((n) => n.key === 'exerciseBreathe')).toBe(false);
      expect(plan.find((n) => n.key === 'kicks')?.deeplink).toBe('/tools/kicks');
      const early = planNotifications({ ...all, mode: 'pregnancy', pregnancyLmp: '2026-09-01' });
      expect(early.some((n) => n.key === 'kicks')).toBe(false);
    });

    it('günlük sınır aşılmaz ve temel hatırlatmalar etkileşime yer açmak için düşmez', () => {
      const plan = planNotifications(all);
      const perDay = new Map<string, number>();
      for (const n of plan.filter((x) => !x.id.startsWith('appt-'))) {
        const d = n.at.toDateString();
        perDay.set(d, (perDay.get(d) ?? 0) + 1);
      }
      for (const c of perDay.values()) expect(c).toBeLessThanOrEqual(DAILY_CAP);
      const core = planNotifications(base).filter((n) => ['periodSoon', 'periodToday', 'pms', 'late'].includes(n.key)).map((n) => n.id);
      expect(plan.map((n) => n.id)).toEqual(expect.arrayContaining(core));
    });

    it('türler tek tek kapatılabilir; her türün ayar metni var', () => {
      const keys = planNotifications({ ...all, muted: ['exercise', 'tips'] }).map((n) => n.key);
      expect(keys.some((k) => /^exercise|comeback|lunaAsk|newStories|readTonight/.test(k))).toBe(false);
      for (const t of NOTIF_TYPES) {
        expect((tr.notifSettings.type as Record<string, unknown>)[t]).toBeTruthy();
        expect((en.notifSettings.type as Record<string, unknown>)[t]).toBeTruthy();
      }
    });

    it('her bildirim anahtarının tr/en başlık ve metni var', () => {
      for (const mode of ['cycle', 'ttc', 'perimenopause'] as const)
        for (const n of planNotifications({ ...all, mode })) {
          for (const L of [tr, en]) {
            const e = (L.notif as Record<string, { title?: string; body?: string }>)[n.key];
            expect(e?.title && e?.body).toBeTruthy();
          }
        }
    });
  });

  it('seriye ödül yakınsa bildirim ödülü söyler (B-10)', () => {
    const n = planNotifications({ ...base, muted: [], streakDays: 2, loggedToday: false, now: new Date(2026, 9, 17, 10, 0) }).find((x) => x.id === 'streak-2026-10-17');
    expect(n).toMatchObject({ key: 'streakGoal', params: { count: 1, item: 'hoodie' }, deeplink: '/rewards' });
    expect(tr.notif.streakGoal.body).toContain('$t(avatar.items.{{item}})');
  });
});

describe('ilk 7 gün karşılama', () => {
  const onboardedAt = new Date(2026, 9, 17, 9, 0).toISOString();
  const run = (o: Partial<PlanInput> = {}) => planNotifications({ ...base, muted: [], onboardedAt, ...o }).filter((n) => n.id.startsWith('welcome-'));

  it('kurulumdan sonraki 7 gün, her gün 19:00 tek adım', () => {
    const w = run();
    expect(w.map((n) => n.id)).toEqual(['welcome-1', 'welcome-2', 'welcome-3', 'welcome-4', 'welcome-5', 'welcome-6', 'welcome-7']);
    expect(w[0].at).toEqual(new Date(2026, 9, 18, 19, 0));
    expect(w[0].deeplink).toBe('/log/2026-10-18');
    expect(w[6].key).toBe('welcomeWeek1');
  });

  it('moda göre 3. gün: gebelikte hafta, perimenopozda araç', () => {
    expect(run({ mode: 'pregnancy', pregnancyLmp: '2026-08-01' })[2]).toMatchObject({ key: 'welcomeWeek', deeplink: '/tools/week/11' });
    expect(run({ mode: 'perimenopause' })[2]).toMatchObject({ key: 'welcomePeri', deeplink: '/tools/peri' });
    expect(run()[2]).toMatchObject({ key: 'welcomeCalendar' });
  });

  it('karşılama haftasında genel davetler susar; ipuçları kapalıysa karşılama da gelmez', () => {
    const all = planNotifications({ ...base, muted: [], onboardedAt });
    expect(all.some((n) => n.at < new Date(2026, 9, 25) && ['lunaAsk', 'newStories', 'readTonight', 'comeback'].includes(n.key))).toBe(false);
    expect(all.some((n) => n.key === 'newStories')).toBe(true); // hafta bitince geri gelir
    expect(run({ muted: ['tips'] })).toEqual([]);
  });

  it('8 gün sonra karşılama yok', () => {
    expect(run({ now: new Date(2026, 9, 26, 10, 0) })).toEqual([]);
  });

  it('metinler TR/EN var', () => {
    for (const k of ['welcomeLog', 'welcomeLuna', 'welcomeWeek', 'welcomePeri', 'welcomeCalendar', 'welcomeArticle', 'welcomeCommunity', 'welcomeWardrobe', 'welcomeWeek1']) {
      expect((tr.notif as Record<string, { title?: string }>)[k]?.title).toBeTruthy();
      expect((en.notif as Record<string, { title?: string }>)[k]?.title).toBeTruthy();
    }
  });
});
