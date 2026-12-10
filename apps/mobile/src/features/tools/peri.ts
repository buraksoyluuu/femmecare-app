import { addDays, toISODate } from '@/features/onboarding/model';

/** PM: son N haftanın haftalık sıcak basması / gece terlemesi sayıları (eskiden yeniye). */
export function weeklyCounts(events: { kind: string; at: string }[], weeks: number, today = new Date()) {
  const out: { weekStart: string; hot: number; sweat: number }[] = [];
  const day = (today.getDay() + 6) % 7; // Pazartesi = 0
  const thisMonday = addDays(today, -day);
  for (let w = weeks - 1; w >= 0; w--) {
    const start = addDays(thisMonday, -7 * w);
    const end = addDays(start, 7);
    const s = toISODate(start);
    const e = toISODate(end);
    const inWeek = events.filter((x) => x.at.slice(0, 10) >= s && x.at.slice(0, 10) < e);
    out.push({ weekStart: s, hot: inWeek.filter((x) => x.kind === 'hot_flash').length, sweat: inWeek.filter((x) => x.kind === 'night_sweat').length });
  }
  return out;
}

export const TRIGGERS = ['coffee', 'hotDrink', 'spicy', 'alcohol', 'stress', 'heat', 'smoking', 'unknown'] as const;

/** PM2 tetikleyici simgeleri ('sleep' eski kayıtlar için). */
export const TRIGGER_EMOJI: Record<string, string> = { coffee: '☕', hotDrink: '🍵', spicy: '🌶️', alcohol: '🍷', stress: '😰', heat: '🌡️', smoking: '🚬', unknown: '🤷‍♀️', sleep: '😴' };

/** PM2 süre seçenekleri → saniye. */
export const DURATIONS = { lt1: 40, m1to5: 180, m5plus: 420 } as const;

export const splitTags = (tag: string | null) => (tag ? tag.split(',').map((x) => x.trim()).filter(Boolean) : []);

/** PRO perimenopoz analizi: ortalama şiddet/süre, gece oranı, en sık tetikleyiciler. */
export function periAnalysis(all: { kind: string; at: string; intensity: number; duration_sec: number | null; trigger_tag: string | null }[]) {
  const events = all.filter((e) => e.kind === 'hot_flash' || e.kind === 'night_sweat');
  const hot = events.filter((e) => e.kind === 'hot_flash');
  const total = events.length;
  const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const durations = hot.map((e) => e.duration_sec).filter((x): x is number => x != null);
  const night = events.filter((e) => {
    const h = new Date(e.at).getHours();
    return h >= 22 || h < 6;
  }).length;
  const tags = new Map<string, number>();
  hot.forEach((e) => splitTags(e.trigger_tag).forEach((tg) => tags.set(tg, (tags.get(tg) ?? 0) + 1)));
  return {
    total,
    avgIntensity: avg(events.map((e) => e.intensity)),
    avgDurationMin: durations.length ? Math.max(1, Math.round(avg(durations) / 60)) : null,
    nightPct: total ? Math.round((night / total) * 100) : 0,
    topTriggers: [...tags.entries()].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count).slice(0, 3),
  };
}

/** PM4: son 7 gecenin sabah kontrolleri (ort. kalite, terlemeli gece sayısı). */
export function sleepSummary(events: { kind: string; at: string; intensity: number; quality?: number | null }[], today = new Date()) {
  const since = toISODate(addDays(today, -7));
  const checks = events.filter((e) => e.kind === 'sleep_check' && e.at.slice(0, 10) > since);
  const q = checks.map((c) => c.quality).filter((x): x is number => x != null);
  return {
    nights: checks.length,
    avgQuality: q.length ? Math.round((q.reduce((a, b) => a + b, 0) / q.length) * 10) / 10 : null,
    sweatyNights: checks.filter((c) => c.intensity >= 2).length,
  };
}

type Ev = { kind: string; at: string; intensity: number; trigger_tag: string | null; quality?: number | null };

/**
 * PM1 perimenopoz Bugün özeti: bugün/dün sıcak basması, 7 gün ortalaması, öğleden sonra yoğunlaşma örüntüsü,
 * tetikleyici yüzdeleri (son 30 gün) ve son 7 gece uyku şeridi. Saatler cihazın yerel saatine göredir.
 */
export function periToday(events: Ev[], today = new Date()) {
  const iso = (d: Date) => toISODate(d);
  const localDay = (at: string) => iso(new Date(at));
  // Madde 3: ana kart, analiz ve geçmiş aynı kaynaktan — vazomotor olaylar (sıcak basması + gece terlemesi).
  const hot = events.filter((e) => VASO_KINDS.includes(e.kind as VasoKind));
  const todayIso = iso(today);
  const yIso = iso(addDays(today, -1));
  const todayEv = hot.filter((e) => localDay(e.at) === todayIso);
  const todayCount = todayEv.length;
  const todayHot = todayEv.filter((e) => e.kind === 'hot_flash').length;
  const todaySweat = todayEv.filter((e) => e.kind === 'night_sweat').length;
  const yesterdayCount = hot.filter((e) => localDay(e.at) === yIso).length;
  const last7 = hot.filter((e) => localDay(e.at) > iso(addDays(today, -7)) && localDay(e.at) <= todayIso);
  const avg7 = Math.round(last7.length / 7);

  const last14 = hot.filter((e) => localDay(e.at) > iso(addDays(today, -14)));
  const afternoon = last14.filter((e) => {
    const h = new Date(e.at).getHours();
    return h >= 13 && h < 17;
  }).length;
  const afternoonPct = last14.length >= 5 ? Math.round((afternoon / last14.length) * 100) : null;

  const last30 = hot.filter((e) => localDay(e.at) > iso(addDays(today, -30)));
  const counts = new Map<string, number>();
  last30.forEach((e) => splitTags(e.trigger_tag).forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
  const triggers = [...counts.entries()]
    .map(([tag, n]) => ({ tag, pct: Math.round((n / last30.length) * 100) }))
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 4);

  const nights = Array.from({ length: 7 }, (_, i) => {
    const d = iso(addDays(today, i - 6));
    const check = events.find((e) => e.kind === 'sleep_check' && localDay(e.at) === d);
    const sweat = events.some((e) => e.kind === 'night_sweat' && localDay(e.at) === d) || (check ? check.intensity >= 2 : false);
    return { date: d, sweat, quality: check?.quality ?? null };
  });

  return { todayCount, todayHot, todaySweat, level: periLevel(todayCount), yesterdayCount, diff: todayCount - yesterdayCount, avg7, afternoonPct, triggers, total30: last30.length, nights };
}

/** PM5 saat dilimleri (yerel saat). */
export const DAY_PARTS = [
  { id: 'morning', emoji: '🌅', from: 6, to: 12 },
  { id: 'noon', emoji: '☀️', from: 12, to: 17 },
  { id: 'evening', emoji: '🌆', from: 17, to: 22 },
  { id: 'night', emoji: '🌙', from: 22, to: 6 },
] as const;

const partOf = (h: number) => DAY_PARTS.find((p) => (p.from < p.to ? h >= p.from && h < p.to : h >= p.from || h < p.to))!.id;

/**
 * PM5 sıcak basması analizi (son N gün): toplam, günlük ortalama, önceki N güne göre değişim, günlük sayılar,
 * gün içi dağılım ve tetikleyici yüzdeleri. Saatler cihazın yerel saatine göredir.
 */
export function hotFlashStats(events: Ev[], days: number, today = new Date()) {
  const hot = events.filter((e) => VASO_KINDS.includes(e.kind as VasoKind));
  const dayIso = (at: string) => toISODate(new Date(at));
  const start = toISODate(addDays(today, -(days - 1)));
  const prevStart = toISODate(addDays(today, -(2 * days - 1)));
  const cur = hot.filter((e) => dayIso(e.at) >= start);
  const prev = hot.filter((e) => dayIso(e.at) >= prevStart && dayIso(e.at) < start);
  const daily = Array.from({ length: days }, (_, i) => {
    const d = toISODate(addDays(today, i - (days - 1)));
    return { date: d, count: cur.filter((e) => dayIso(e.at) === d).length };
  });
  const parts = DAY_PARTS.map((p) => ({ id: p.id, emoji: p.emoji, pct: cur.length ? Math.round((cur.filter((e) => partOf(new Date(e.at).getHours()) === p.id).length / cur.length) * 100) : 0 }));
  const tags = new Map<string, number>();
  cur.forEach((e) => splitTags(e.trigger_tag).forEach((g) => tags.set(g, (tags.get(g) ?? 0) + 1)));
  const triggers = [...tags.entries()]
    .filter(([g]) => g !== 'unknown')
    .map(([tag, n]) => ({ tag, pct: Math.round((n / cur.length) * 100) }))
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 5);
  return {
    total: cur.length,
    hotTotal: cur.filter((e) => e.kind === 'hot_flash').length,
    sweatTotal: cur.filter((e) => e.kind === 'night_sweat').length,
    avg: Math.round((cur.length / days) * 10) / 10,
    change: prev.length ? Math.round(((cur.length - prev.length) / prev.length) * 100) : null,
    daily,
    parts,
    peak: [...parts].sort((a, b) => b.pct - a.pct)[0],
    triggers,
  };
}

// ------------------------------------------------------------------ madde 3–4, 18: tek kaynak, ikon, tekrar koruması

export const VASO_KINDS = ['hot_flash', 'night_sweat'] as const;
export type VasoKind = (typeof VASO_KINDS)[number];
/** Madde 18: aynı semptom her ekranda aynı ikon. */
export const PERI_ICON: Record<string, string> = { hot_flash: '🔥', night_sweat: '💦', sleep_check: '🌙' };

/** Ana kart düzeyi: 0 sakin, 1–3 hafif, 4+ yoğun. */
export function periLevel(n: number): 'calm' | 'light' | 'intense' {
  return n <= 0 ? 'calm' : n <= 3 ? 'light' : 'intense';
}

/** Aynı tür için 60 sn içinde ikinci dokunuş → onay sor. */
export const DUPLICATE_WINDOW_MS = 60_000;
export function isQuickDuplicate(events: { kind: string; at: string }[], kind: string, now = new Date()): boolean {
  return events.some((e) => e.kind === kind && now.getTime() - new Date(e.at).getTime() >= 0 && now.getTime() - new Date(e.at).getTime() < DUPLICATE_WINDOW_MS);
}

/** Bugün listesi: aynı tür, aynı dakika ve aynı şiddetteki ardışık kayıtlar tek satırda "×N". */
export function groupEntries<T extends { id: string; kind: string; at: string; intensity: number }>(list: T[]): (T & { count: number; ids: string[] })[] {
  const out: (T & { count: number; ids: string[] })[] = [];
  for (const e of list) {
    const prev = out[out.length - 1];
    if (prev && prev.kind === e.kind && prev.intensity === e.intensity && Math.abs(new Date(e.at).getTime() - new Date(prev.at).getTime()) < DUPLICATE_WINDOW_MS) {
      prev.count += 1;
      prev.ids.push(e.id);
    } else out.push({ ...e, count: 1, ids: [e.id] });
  }
  return out;
}

/**
 * Madde 8: doktor PDF'i ve analiz için perimenopoz özeti — 14/30/90 gün vazomotor sayıları,
 * en sık tetikleyiciler, uyku kalitesi ile gece terlemesi ilişkisi.
 */
export function periReportSummary(events: { kind: string; at: string; intensity: number; trigger_tag: string | null; quality?: number | null }[], today = new Date()) {
  const by = (d: number) => hotFlashStats(events, d, today);
  const s90 = by(90);
  const checks = events.filter((e) => e.kind === 'sleep_check' && e.quality != null && new Date(e.at) > addDays(today, -30));
  const day = (at: string) => toISODate(new Date(at));
  const sweatDays = new Set(events.filter((e) => e.kind === 'night_sweat').map((e) => day(e.at)));
  const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);
  const withSweat = checks.filter((c) => sweatDays.has(day(c.at)) || c.intensity >= 2).map((c) => c.quality as number);
  const without = checks.filter((c) => !(sweatDays.has(day(c.at)) || c.intensity >= 2)).map((c) => c.quality as number);
  return {
    d14: by(14).total,
    d30: by(30).total,
    d90: s90.total,
    hot90: s90.hotTotal,
    sweat90: s90.sweatTotal,
    triggers: s90.triggers,
    parts: s90.parts,
    sleepAvg: avg(checks.map((c) => c.quality as number)),
    sleepWithSweat: avg(withSweat),
    sleepWithout: avg(without),
  };
}
