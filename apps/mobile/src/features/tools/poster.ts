import type { TFunction } from 'i18next';

import { addDays, parseISODate } from '@/features/onboarding/model';

import { WEEKS } from './pregnancy';

/** PRO: gebelik posteri (PDF). Özel çizimler gelene kadar meyve emojileri kullanılır. */
export const POSTER_THEMES = {
  rose: { bg: '#FDF2F4', accent: '#C0304F', cell: '#FFFFFF' },
  violet: { bg: '#F5F0FE', accent: '#7C3AED', cell: '#FFFFFF' },
  sand: { bg: '#F5F3F3', accent: '#1B1F32', cell: '#FFFFFF' },
} as const;
export type PosterTheme = keyof typeof POSTER_THEMES;

export function posterHtml(o: { lmp: string; currentWeek: number; theme: PosterTheme; name: string | null; t: TFunction; locale: string }): string {
  const c = POSTER_THEMES[o.theme];
  const lmp = parseISODate(o.lmp);
  const cells = Array.from({ length: 37 }, (_, i) => i + 4)
    .map((w) => {
      const info = WEEKS[w];
      const date = addDays(lmp, w * 7).toLocaleDateString(o.locale, { day: 'numeric', month: 'short' });
      const cur = w === o.currentWeek;
      return `<div class="cell${cur ? ' cur' : ''}${w < o.currentWeek ? ' past' : ''}"><div class="e">${info.emoji}</div><b>${w}</b><small>${date}</small></div>`;
    })
    .join('');
  const due = addDays(lmp, 280).toLocaleDateString(o.locale, { day: 'numeric', month: 'long', year: 'numeric' });
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @page{size:A4;margin:18mm}body{font-family:-apple-system,Helvetica,Arial,sans-serif;background:${c.bg};color:#1b1f32;margin:0;padding:24px}
    h1{color:${c.accent};margin:0;font-size:28px}p{margin:4px 0 18px;color:#4a5068}
    .g{display:grid;grid-template-columns:repeat(6,1fr);gap:10px}.cell{background:${c.cell};border-radius:14px;padding:10px;text-align:center}
    .cell .e{font-size:26px}.cell b{display:block;font-size:15px;color:${c.accent}}.cell small{color:#8a90a6;font-size:10px}
    .cur{outline:3px solid ${c.accent}}.past{opacity:.55}
  </style></head><body>
    <h1>${o.name ? `${o.name} · ` : ''}${o.t('tools.poster.title')}</h1>
    <p>${o.t('tools.pregnancy.due')}: ${due}</p>
    <div class="g">${cells}</div>
    <p style="margin-top:18px;font-size:10px">${o.t('tools.pregnancy.disclaimer')}</p>
  </body></html>`;
}

/**
 * PRO randevu paketi: doğum öncesi bakım ve tarama zamanlaması önerisi.
 * ⚕️ Haftalar Sağlık Bakanlığı doğum öncesi bakım rehberi esas alınarak jinekolog tarafından onaylanmalı.
 */
/** ⚕️ T.C. Sağlık Bakanlığı Doğum Öncesi Bakım Yönetim Rehberi: en az 4 izlem (≤14, 18–24, 28–32, 36–38. hafta) + tarama testleri. */
export const APPOINTMENT_PACK = [
  { key: 'firstVisit', week: 8 },
  { key: 'combinedTest', week: 12 },
  { key: 'secondVisit', week: 18 },
  { key: 'anatomyScan', week: 20 },
  { key: 'ogtt', week: 25 },
  { key: 'tdap', week: 28 },
  { key: 'thirdVisit', week: 30 },
  { key: 'fourthVisit', week: 37 },
] as const;

export function packDates(lmp: string, now: Date) {
  const firstVisitEnd = addDays(parseISODate(lmp), 14 * 7);
  return APPOINTMENT_PACK.map((a) => {
    let d = addDays(parseISODate(lmp), a.week * 7);
    // ⚕️ İlk kontrol 14. haftaya kadar yapılabilir: 8. hafta geçtiyse ve hâlâ ≤14 ise kaybolmasın, en yakın güne öner.
    if (a.key === 'firstVisit' && d <= now && now < firstVisitEnd) d = addDays(now, 1);
    d.setHours(10, 0, 0, 0);
    return { ...a, at: d };
  })
    .filter((a) => a.at > now)
    .sort((x, y) => x.at.getTime() - y.at.getTime());
}
