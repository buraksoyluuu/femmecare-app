import { looksLikePII, timeAgo } from '@/features/community/api';
import { findPatterns, insightsFor, streak } from '@/features/insights/model';
import { planNotifications } from '@/features/notifications/plan';
import { addDays, toISODate } from '@/features/onboarding/model';
import { partnerSummary } from '@/features/partner/api';
import { canShowAd, canShowProactive, DEFAULT_CAPS, recordDismiss, recordShown, type PaywallHistory } from '@/features/pro/rules';
import { buildReport } from '@/features/report/model';
import { composeAvatar, parseAvatar } from '@/features/rewards/api';
import { weeklyCounts } from '@/features/tools/peri';
import { contractionStats, pregnancyInfo } from '@/features/tools/pregnancy';
import type { DailyLog } from '@/types/database';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/providers/AuthProvider', () => ({ useAuth: () => ({ session: null }) }));

const DAY = 86_400_000;
const log = (date: string, entries: Record<string, number> = {}, flow: DailyLog['flow'] = null) => ({ log_date: date, entries, flow }) as DailyLog;

describe('topluluk istemci kontrolleri', () => {
  it('CS5 kişisel bilgi', () => {
    expect(looksLikePII('ara beni 0532 123 45 67')).toBe(true);
    expect(looksLikePII('mail: ayse@ornek.com')).toBe(true);
    expect(looksLikePII('TC 12345678901')).toBe(true);
    expect(looksLikePII('3 gündür kramp var, 2 ağrı kesici aldım')).toBe(false);
  });
  it('zaman', () => {
    const now = new Date('2026-11-25T12:00:00Z');
    expect(timeAgo('2026-11-25T11:58:00Z', now)).toEqual({ key: 'm', n: 2 });
    expect(timeAgo('2026-11-23T12:00:00Z', now)).toEqual({ key: 'd', n: 2 });
  });
});

describe('paywall sıklığı (PR)', () => {
  const caps = { ...DEFAULT_CAPS, enabled: true };
  const installed = 0;
  const empty: PaywallHistory = { shown: [], dismissStreak: 0, lastDismissAt: null };
  it('ilk 3 gün yok, kapalıysa hiç, hassas akışta hiç', () => {
    expect(canShowProactive(empty, caps, installed, 2 * DAY, false)).toBe(false);
    expect(canShowProactive(empty, caps, installed, 4 * DAY, false)).toBe(true);
    expect(canShowProactive(empty, { ...caps, enabled: false }, installed, 4 * DAY, false)).toBe(false);
    expect(canShowProactive(empty, caps, installed, 4 * DAY, true)).toBe(false);
  });
  it('günde 1, haftada 3', () => {
    let h = recordShown(empty, 10 * DAY);
    expect(canShowProactive(h, caps, installed, 10 * DAY + 1000, false)).toBe(false);
    h = recordShown(recordShown(h, 11 * DAY + 10), 12 * DAY + 10);
    expect(canShowProactive(h, caps, installed, 13 * DAY + 20, false)).toBe(false);
    expect(canShowProactive(h, caps, installed, 17 * DAY + 20, false)).toBe(true);
  });
  it('3 kapatmada 7 gün ara', () => {
    let h = empty;
    for (const d of [10, 11, 12]) h = recordDismiss(h, d * DAY, caps);
    expect(canShowProactive(h, caps, installed, 15 * DAY, false)).toBe(false);
    expect(canShowProactive(h, caps, installed, 20 * DAY, false)).toBe(true);
  });
  it('reklam: PRO yok, ilk 7 gün yok, günde ≤3', () => {
    const ads = { enabled: true, first_days_free: 7, max_per_day: 3 };
    expect(canShowAd(0, ads, 0, 3 * DAY, false)).toBe(false);
    expect(canShowAd(0, { ...ads, first_days_free: 0 }, 0, 0, false)).toBe(true);
    expect(canShowAd(0, ads, 0, 8 * DAY, false)).toBe(true);
    expect(canShowAd(3, ads, 0, 8 * DAY, false)).toBe(false);
    expect(canShowAd(0, ads, 0, 8 * DAY, true)).toBe(false);
  });
});

describe('döngü raporu (D)', () => {
  const periods = [
    { start: '2026-07-01', end: '2026-07-05' },
    { start: '2026-07-29', end: '2026-08-02' },
    { start: '2026-08-30', end: '2026-09-09' },
    { start: '2026-09-15', end: '2026-09-19' },
  ];
  const logs = [log('2026-07-01', { cramp: 2 }, 'heavy'), log('2026-07-29', { cramp: 1, 'sex.protected': 1 }), log('2026-08-30', { headache: 1 })];
  it('ortalama, aralık, uyarılar; cinsel kayıt rapora girmez', () => {
    const r = buildReport(periods, logs, 12);
    expect(r.cycles[0].start).toBe('2026-09-15');
    expect(r.cycles[0].cycleDays).toBeNull();
    expect(r.minCycle).toBe(16);
    expect(r.maxCycle).toBe(32);
    expect(r.flags).toEqual(expect.arrayContaining(['shortCycles', 'longPeriods', 'irregular']));
    expect(r.topSymptoms.find((s) => s.id.startsWith('sex.'))).toBeUndefined();
  });
  it('ücretsiz 3 döngü', () => expect(buildReport(periods, logs, 3).cycles).toHaveLength(3));
});

describe('içgörüler (I)', () => {
  const today = new Date('2026-11-25T12:00:00');
  const iso = (d: Date) => toISODate(d);
  it('seri ve kayıt hatırlatması', () => {
    const logs = [0, 1, 2].map((i) => log(iso(addDays(today, -i))));
    expect(streak(logs, today)).toBe(3);
    expect(insightsFor({ mode: 'cycle', periods: [], logs: [], cycleLength: 28, today }).map((i) => i.kind)).toEqual(['logNudge']);
  });

  it('PRO içgörüleri: döngü aralığı, en sık belirti, ruh hali dengesi (B-15)', () => {
    const periods = ['2026-06-01', '2026-06-29', '2026-07-28', '2026-08-25'].map((s) => ({ start: s, end: s }));
    const logs = Array.from({ length: 6 }, (_, k) => ({
      log_date: toISODate(addDays(today, -k)),
      entries: { cramp: 1, ...(k < 4 ? { 'mood.happy': 1 } : { 'mood.sad': 1 }), 'sex.protected': 1 },
    })) as never[];
    const r = insightsFor({ mode: 'cycle', periods, logs, cycleLength: 28, today });
    expect(r.find((i) => i.kind === 'cycleRange')).toMatchObject({ min: 28, max: 29, cycles: 3 });
    expect(r.find((i) => i.kind === 'topSymptom')).toMatchObject({ symptom: 'cramp', days: 6 });
    expect(r.find((i) => i.kind === 'moodBalance')).toMatchObject({ good: 4, low: 2 });
  });
  it('örüntü: son döngülerin aynı gününde tekrar eden belirti', () => {
    const starts = ['2026-08-01', '2026-08-29', '2026-09-26', '2026-10-24'];
    const periods = starts.map((s) => ({ start: s, end: iso(addDays(new Date(s + 'T12:00:00'), 4)) }));
    const logs = starts.slice(0, 3).map((s) => log(iso(addDays(new Date(s + 'T12:00:00'), 1)), { cramp: 2 }));
    expect(findPatterns(periods, logs, 2)[0]).toMatchObject({ symptom: 'cramp', cycles: 3 });
  });
});

describe('gebelik / perimenopoz araçları', () => {
  it('hafta, trimester, meyve', () => {
    const i = pregnancyInfo('2026-06-01', new Date('2026-11-25T12:00:00'));
    expect(i.week).toBe(25);
    expect(i.trimester).toBe(2);
    expect(i.card.fruit).toBe('broccoli'); // Figma FR6
  });
  it('5-1-1', () => {
    const now = Date.UTC(2026, 10, 25, 12);
    const list = Array.from({ length: 7 }, (_, k) => ({
      started_at: new Date(now - (60 - k * 5) * 60_000).toISOString(),
      ended_at: new Date(now - (60 - k * 5) * 60_000 + 60_000).toISOString(),
    }));
    const s = contractionStats(list, now);
    expect(s.count).toBe(7);
    expect(s.rule511).toBe(true);
  });
  it('haftalık sıcak basması', () => {
    const w = weeklyCounts([{ kind: 'hot_flash', at: '2026-11-24T10:00:00Z' }, { kind: 'night_sweat', at: '2026-11-17T03:00:00Z' }], 2, new Date('2026-11-25T12:00:00'));
    expect(w).toEqual([
      { weekStart: '2026-11-16', hot: 0, sweat: 1 },
      { weekStart: '2026-11-23', hot: 1, sweat: 0 },
    ]);
  });
});

describe('partner ve dolap', () => {
  it('partner özeti', () => {
    const s = partnerSummary(
      {
        name: 'A', avatar: null, mode: 'cycle',
        my_share: { cycle: true, mood: false, symptoms: false }, shares: { cycle: true, mood: false, symptoms: false },
        cycle: { avg_cycle_length: 28, avg_period_length: 5, regularity: 'regular', pregnancy_lmp: null, periods: [{ start: '2026-11-10', end: '2026-11-14' }] },
        recent: null,
      },
      new Date('2026-11-25T12:00:00'),
    );
    expect(s).toMatchObject({ kind: 'cycle', inPeriod: false, daysToPeriod: 13 });
  });
  it('PRO bitince pelerin düşer', () => {
    const a = composeAvatar('🌙', ['cape', 'scarf'], { start: true, pro: true, partner: true, streak_3: false, streak_7: false, stories_5: false, first_log: false, logs_30: false, cycles_3: false, stories_20: false });
    expect(parseAvatar(a)).toEqual({ base: '🌙', items: ['scarf', 'cape'] });
    expect(composeAvatar('🌙', parseAvatar(a).items, { start: true, pro: false, partner: true, streak_3: false, streak_7: false, stories_5: false, first_log: false, logs_30: false, cycles_3: false, stories_20: false })).toBe('🌙🧣');
  });
});

describe('randevu bildirimi', () => {
  it('hatırlatma zamanı ve ufuk', () => {
    const now = new Date('2026-11-25T08:00:00Z');
    const plan = planNotifications({
      enabled: true, mode: 'perimenopause', slot: 'morning', leadDays: 2, periods: [], settings: { cycleLength: 28, periodLength: 5, regularity: 'unsure' },
      pregnancyLmp: null, now,
      appointments: [
        { id: 'a', starts_at: '2026-11-27T10:00:00Z', title: 'Kontrol', remind_min: 60 },
        { id: 'b', starts_at: '2026-11-27T10:00:00Z', title: 'Yok', remind_min: 0 },
        { id: 'c', starts_at: '2027-06-01T10:00:00Z', title: 'Uzak', remind_min: 60 },
      ],
    });
    const appts = plan.filter((p) => p.key === 'appointment');
    expect(appts).toHaveLength(1);
    expect(appts[0].at.toISOString()).toBe('2026-11-27T09:00:00.000Z');
  });
});

describe('tam ekran reklam kuralı', () => {
  const { canShowInterstitial } = require('../pro/rules') as typeof import('../pro/rules');
  const base = { now: 1_000_000_000, today: '2026-12-08', pro: false, firstSession: false, placement: 'log_saved' };
  const st = { day: '', count: 0, lastAt: 0 };
  it('ücretsiz, ilk oturum değil, sınır altı → gösterilir', () => expect(canShowInterstitial(st, null, base)).toBe(true));
  it('PRO ve ilk oturumda gösterilmez', () => {
    expect(canShowInterstitial(st, null, { ...base, pro: true })).toBe(false);
    expect(canShowInterstitial(st, null, { ...base, firstSession: true })).toBe(false);
  });
  it('3 dakikadan sık ve günde 4ten fazla gösterilmez', () => {
    expect(canShowInterstitial({ day: base.today, count: 1, lastAt: base.now - 60_000 }, null, base)).toBe(false);
    expect(canShowInterstitial({ day: base.today, count: 4, lastAt: 0 }, null, base)).toBe(false);
    expect(canShowInterstitial({ day: '2026-12-07', count: 4, lastAt: 0 }, null, base)).toBe(true);
  });
  it('sunucudan kapatılabilir ve yer listesi uygulanır', () => {
    expect(canShowInterstitial(st, { enabled: false }, base)).toBe(false);
    expect(canShowInterstitial(st, { placements: ['story_done'] }, base)).toBe(false);
  });
});

describe('zorunlu / isteğe bağlı güncelleme', () => {
  const { updateState, cmpVersion } = require('../update/version') as typeof import('../update/version');
  it('sürüm karşılaştırma', () => {
    expect(cmpVersion('1.0', '1.0.0')).toBe(0);
    expect(cmpVersion('1.2', '1.10')).toBe(-1);
  });
  it('min altı zorunlu, latest altı isteğe bağlı', () => {
    expect(updateState('1.0', { min: '1.1', latest: '1.2' })).toBe('required');
    expect(updateState('1.1', { min: '1.1', latest: '1.2' })).toBe('optional');
    expect(updateState('1.2', { min: '1.1', latest: '1.2' })).toBe('ok');
    expect(updateState('1.0', null)).toBe('ok');
  });
});

describe('analitik: sağlık verisi gönderilmez', () => {
  const { clean, screenName } = require('../analytics') as typeof import('../analytics');
  it('yalnızca izinli parametreler geçer', () => {
    expect(clean({ placement: 'log_saved', symptom: 'cramp', mood: 'sad', plan: 'ANNUAL' } as never)).toEqual({ placement: 'log_saved', plan: 'ANNUAL' });
  });
  it('ekran adı rota şablonudur', () => {
    expect(screenName(['(tabs)', 'today'])).toBe('/today');
    expect(screenName(['log', '[date]'])).toBe('/log/[date]');
  });
});
