import { useState } from 'react';

import { Page, useAsync } from '../components';
import { errText, supabase } from '../lib/supabase';

type Stats = {
  tokens: number;
  users_with_token: number;
  sent_7d: number;
  skipped_7d: number;
  failed_7d: number;
  read_7d: number;
  recent: { type: string; title: string; status: string; reason: string | null; scheduled_at: string; sent_at: string | null }[];
};

const LINKS = [
  ['', 'Yok (Bildirim Merkezi)'],
  ['/(tabs)/today', 'Bugün'],
  ['/(tabs)/community', 'Topluluk'],
  ['/articles', 'Makaleler'],
  ['/luna', 'Luna'],
  ['/paywall', 'PRO'],
  ['/rewards', 'Ödüller'],
] as const;

/** Duyuru push'u (NT8): kullanıcının dilinde, mod segmentine, ileri tarihli planlanabilir. */
export function Push() {
  const stats = useAsync(async () => (await supabase.rpc('admin_push_stats')).data as Stats | null, []);
  const [f, setF] = useState({ title_tr: '', body_tr: '', title_en: '', body_en: '', deeplink: '', mode: '', at: '' });
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const valid = f.title_tr.trim() && f.body_tr.trim() && f.title_tr.length <= 80 && f.body_tr.length <= 200 && f.title_en.length <= 80 && f.body_en.length <= 200;

  const send = async () => {
    const who = f.mode ? `“${f.mode}” modundaki` : 'tüm';
    if (!window.confirm(`${who} kullanıcılara gönderilsin mi?${f.at ? `\nZaman: ${new Date(f.at).toLocaleString('tr-TR')}` : ''}`)) return;
    setBusy(true);
    setMsg('');
    const { data, error } = await supabase.rpc('admin_broadcast', {
      p_title_tr: f.title_tr.trim(),
      p_body_tr: f.body_tr.trim(),
      p_title_en: f.title_en.trim(),
      p_body_en: f.body_en.trim(),
      p_deeplink: f.deeplink || null,
      p_mode: f.mode || null,
      p_at: f.at ? new Date(f.at).toISOString() : new Date().toISOString(),
    });
    setBusy(false);
    if (error) return setMsg(errText(error));
    setMsg(`${data} kullanıcı için kuyruğa alındı. Gönderici her dakika çalışır.`);
    setF({ ...f, title_tr: '', body_tr: '', title_en: '', body_en: '' });
    stats.reload();
  };

  const s = stats.data;
  return (
    <Page title="Bildirim gönder">
      {s && (
        <div className="row" style={{ gap: 24, flexWrap: 'wrap' }}>
          <span>Kayıtlı cihaz: <b>{s.tokens}</b> ({s.users_with_token} kullanıcı)</span>
          <span>7 gün gönderilen: <b>{s.sent_7d}</b></span>
          <span>Okunan: <b>{s.read_7d}</b></span>
          <span>Atlanan: <b>{s.skipped_7d}</b></span>
          <span>Hatalı: <b>{s.failed_7d}</b></span>
        </div>
      )}
      <h3>Yeni duyuru</h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, maxWidth: 900 }}>
        <label>Başlık (TR) *<input maxLength={80} value={f.title_tr} onChange={(e) => setF({ ...f, title_tr: e.target.value })} /></label>
        <label>Title (EN) — boşsa TR gider<input maxLength={80} value={f.title_en} onChange={(e) => setF({ ...f, title_en: e.target.value })} /></label>
        <label>Metin (TR) * <small className="muted">{f.body_tr.length}/200</small><textarea rows={3} maxLength={200} value={f.body_tr} onChange={(e) => setF({ ...f, body_tr: e.target.value })} /></label>
        <label>Body (EN) <small className="muted">{f.body_en.length}/200</small><textarea rows={3} maxLength={200} value={f.body_en} onChange={(e) => setF({ ...f, body_en: e.target.value })} /></label>
        <label>Dokununca açılacak ekran
          <select value={f.deeplink} onChange={(e) => setF({ ...f, deeplink: e.target.value })}>
            {LINKS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label>Hedef
          <select value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value })}>
            <option value="">Tüm kullanıcılar</option>
            <option value="cycle">Döngü modu</option>
            <option value="pregnancy">Gebelik modu</option>
            <option value="perimenopause">Perimenopoz modu</option>
          </select>
        </label>
        <label>Zaman (boş = hemen)<input type="datetime-local" value={f.at} onChange={(e) => setF({ ...f, at: e.target.value })} /></label>
      </div>
      <p className="muted">⚕️ Sağlık iddiası içeren duyurular uzman onayından geçmeli. Kilit ekranı gizliliğini açan kullanıcılara genel metin gider; duyuruları kapatanlar yalnızca uygulama içinde görür.</p>
      {msg && <p className={msg.includes('kuyruğa') ? 'muted' : 'error'}>{msg}</p>}
      <button className="primary" disabled={!valid || busy} onClick={send}>{busy ? 'Gönderiliyor…' : 'Gönder'}</button>

      <h3>Son bildirimler</h3>
      <table>
        <thead><tr><th>Tür</th><th>Başlık</th><th>Durum</th><th>Plan</th><th>Gönderim</th></tr></thead>
        <tbody>
          {s?.recent.map((r, i) => (
            <tr key={i}>
              <td>{r.type}</td><td>{r.title}</td><td>{r.status}{r.reason ? ` (${r.reason})` : ''}</td>
              <td>{new Date(r.scheduled_at).toLocaleString('tr-TR')}</td><td>{r.sent_at ? new Date(r.sent_at).toLocaleString('tr-TR') : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Page>
  );
}
