import { useState } from 'react';

import { fmt, Page, Status, useAsync } from '../components';
import { errText, supabase } from '../lib/supabase';

type Item = {
  type: 'post' | 'reply'; id: string; body: string; status: string; reason: string | null; created_at: string;
  author_id: string | null; alias: string | null; level: number; group?: string; reports: number;
};
type Alert = { id: string; kind: string; target_type: string; target_id: string; created_at: string };
type Sanction = { id: string; user_id: string; level: number; reason: string; appeal: string | null; appeal_status: string; created_at: string; expires_at: string | null };

const REASON: Record<string, string> = {
  new_member: 'Yeni üye (ilk 3 yazı)', medical_name: 'Doktor/hastane adı', crisis: 'Kriz ifadesi', reports: 'Şikâyet', emergency: 'Acil belirti',
};
const LEVEL = ['', 'Uyarı', '24 saat', '7 gün', 'Kalıcı'];

/** CS-KURAL: kriz ≤15 dk; sıra kriz → şikâyetle bekleyen → ön moderasyon. */
export function Moderation() {
  const [msg, setMsg] = useState('');
  const queue = useAsync(async () => {
    const { data, error } = await supabase.rpc('mod_queue');
    if (error) throw error;
    return data as Item[];
  }, []);
  const alerts = useAsync(async () => {
    const { data } = await supabase.from('moderation_alerts').select('*').is('ack_at', null).order('created_at');
    return (data ?? []) as Alert[];
  }, []);
  const appeals = useAsync(async () => {
    const { data } = await supabase.from('sanctions').select('*').eq('appeal_status', 'pending').order('appeal_at');
    return (data ?? []) as Sanction[];
  }, []);
  const reload = () => { queue.reload(); alerts.reload(); appeals.reload(); };

  const act = async (fn: () => PromiseLike<{ error: unknown }>) => {
    setMsg('');
    const { error } = await fn();
    if (error) setMsg(errText(error));
    reload();
  };

  const decide = (it: Item, decision: 'approve' | 'remove') =>
    act(() => supabase.rpc('mod_decide', { p_type: it.type, p_id: it.id, p_decision: decision, p_note: null }));
  const sanction = (it: Item) => {
    const lvl = Number(prompt('Yaptırım seviyesi: 1 uyarı · 2 24 saat · 3 7 gün · 4 kalıcı', '1'));
    if (!it.author_id || !(lvl >= 1 && lvl <= 4)) return;
    const reason = prompt('Gerekçe (kullanıcıya gösterilir)') ?? '';
    if (!reason.trim()) return;
    void act(() => supabase.rpc('mod_sanction', { p_user: it.author_id, p_level: lvl, p_reason: reason.trim(), p_type: it.type, p_target: it.id }));
  };
  const ago = (d: string) => Math.round((Date.now() - new Date(d).getTime()) / 60000);

  return (
    <Page title="Moderasyon" actions={<button onClick={reload}>Yenile</button>}>
      {msg && <p className="error">{msg}</p>}
      {(alerts.data?.length ?? 0) > 0 && (
        <>
          <h2>🚨 Açık alarmlar</h2>
          <table>
            <tbody>
              {alerts.data!.map((a) => (
                <tr key={a.id}>
                  <td><span className="badge red">{a.kind === 'crisis' ? 'KRİZ' : 'Toplu şikâyet'}</span></td>
                  <td>{a.target_type} · {a.target_id.slice(0, 8)}</td>
                  <td className={a.kind === 'crisis' && ago(a.created_at) > 15 ? 'error' : ''}>{ago(a.created_at)} dk önce {a.kind === 'crisis' && ago(a.created_at) > 15 && '· 15 dk hedefi aşıldı'}</td>
                  <td><button onClick={() => act(() => supabase.rpc('mod_ack_alert', { p_alert: a.id }))}>Gördüm</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="warn">⚕️ Kriz içeriği yayınlanmaz. Kullanıcıya uygulamada güvenlik ekranı gösterildi; gerekiyorsa protokole göre (ruh sağlığı uzmanı onaylı) iletişime geçin.</p>
        </>
      )}

      <h2>Kuyruk</h2>
      <table>
        <thead><tr><th>İçerik</th><th>Yazar</th><th>Neden</th><th>Durum</th><th></th></tr></thead>
        <tbody>
          {queue.loading && <tr><td colSpan={5} className="muted">Yükleniyor…</td></tr>}
          {queue.data?.map((it) => (
            <tr key={it.type + it.id}>
              <td className="body-cell">{it.body}<div className="muted">{it.type === 'post' ? `Gönderi · ${it.group ?? ''}` : 'Yanıt'} · {fmt(it.created_at)}</div></td>
              <td>{it.alias ?? '—'}<div className="muted">L{it.level}</div></td>
              <td>{REASON[it.reason ?? ''] ?? it.reason}{it.reports ? <div className="muted">{it.reports} şikâyet</div> : null}</td>
              <td><Status s={it.status} /></td>
              <td>
                <div className="row">
                  {it.status !== 'published' && <button className="primary" onClick={() => decide(it, 'approve')}>Yayınla</button>}
                  {it.status === 'published' && <button onClick={() => decide(it, 'approve')}>Şikâyeti reddet</button>}
                  <button className="danger" onClick={() => decide(it, 'remove')}>Kaldır</button>
                  {it.author_id && <button onClick={() => sanction(it)}>Yaptırım</button>}
                </div>
              </td>
            </tr>
          ))}
          {queue.data?.length === 0 && <tr><td colSpan={5} className="muted">Kuyruk boş. 🎉</td></tr>}
        </tbody>
      </table>

      <h2>İtirazlar</h2>
      <table>
        <thead><tr><th>Yaptırım</th><th>Gerekçe</th><th>İtiraz</th><th></th></tr></thead>
        <tbody>
          {appeals.data?.map((s) => (
            <tr key={s.id}>
              <td>{LEVEL[s.level]}<div className="muted">{fmt(s.created_at)}</div></td>
              <td>{s.reason}</td>
              <td className="body-cell">{s.appeal}</td>
              <td className="row">
                <button className="primary" onClick={() => act(() => supabase.rpc('mod_resolve_appeal', { p_sanction: s.id, p_accept: true }))}>Kabul</button>
                <button onClick={() => act(() => supabase.rpc('mod_resolve_appeal', { p_sanction: s.id, p_accept: false }))}>Reddet</button>
              </td>
            </tr>
          ))}
          {appeals.data?.length === 0 && <tr><td colSpan={4} className="muted">Bekleyen itiraz yok.</td></tr>}
        </tbody>
      </table>
    </Page>
  );
}
