import type { TFunction } from 'i18next';

import type { Report } from './model';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Doktor için PDF (PRO). Cinsel sağlık kayıtları rapora girmez. */
export function reportHtml(r: Report, o: { t: TFunction; locale: string; name: string | null; birthYear: number | null }): string {
  const { t, locale } = o;
  const d = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
  const rows = r.cycles
    .map(
      (c) => `<tr><td>${d(c.start)}</td><td>${c.cycleDays ?? '—'}</td><td>${c.periodDays}</td><td>${c.heavyDays}</td><td>${c.painDays}</td>
        <td>${esc(c.topSymptoms.map((s) => t(`log.item.${s.id}`)).join(', '))}</td></tr>`,
    )
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    body{font-family:-apple-system,Helvetica,Arial,sans-serif;color:#1b1f32;padding:28px;font-size:12px}
    h1{font-size:20px;margin:0 0 4px;color:#c0304f} h2{font-size:14px;margin:22px 0 8px}
    .muted{color:#8a90a6} table{width:100%;border-collapse:collapse} th,td{border:1px solid #e7e5ef;padding:6px 8px;text-align:left}
    th{background:#faf9fc} .grid{display:flex;gap:10px} .tile{flex:1;border:1px solid #e7e5ef;border-radius:10px;padding:10px}
    .tile b{font-size:16px;display:block} .flag{color:#7c3aed}
  </style></head><body>
    <h1>FemmeCare · ${esc(t('report.title'))}</h1>
    <div class="muted">${esc(o.name ?? '')}${o.birthYear ? ` · ${o.birthYear}` : ''} · ${new Date().toLocaleDateString(locale)}</div>
    <h2>${esc(t('report.summary'))}</h2>
    <div class="grid">
      <div class="tile"><b>${r.avgCycle ?? '—'}</b>${esc(t('report.avgCycle'))}</div>
      <div class="tile"><b>${r.avgPeriod ?? '—'}</b>${esc(t('report.avgPeriod'))}</div>
      <div class="tile"><b>${r.minCycle ?? '—'}–${r.maxCycle ?? '—'}</b>${esc(t('report.range'))}</div>
      <div class="tile"><b>${r.loggedDays}</b>${esc(t('report.loggedDays'))}</div>
    </div>
    ${r.flags.length ? `<h2>${esc(t('report.flagsTitle'))}</h2>${r.flags.map((f) => `<div class="flag">• ${esc(t(`report.flags.${f}`))}</div>`).join('')}` : ''}
    <h2>${esc(t('report.cycles', { n: r.cycles.length }))}</h2>
    <table><thead><tr><th>${esc(t('report.colStart'))}</th><th>${esc(t('report.colCycle'))}</th><th>${esc(t('report.colPeriod'))}</th>
      <th>${esc(t('report.colHeavy'))}</th><th>${esc(t('report.colPain'))}</th><th>${esc(t('report.colSymptoms'))}</th></tr></thead><tbody>${rows}</tbody></table>
    ${r.topSymptoms.length ? `<h2>${esc(t('report.topSymptoms'))}</h2><div>${r.topSymptoms.map((s) => `${esc(t(`log.item.${s.id}`))} (${s.days})`).join(' · ')}</div>` : ''}
    <p class="muted" style="margin-top:28px">${esc(t('report.disclaimer'))}</p>
  </body></html>`;
}
