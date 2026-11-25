import { useState } from 'react';

import { Page, useAsync } from '../components';
import { errText, supabase } from '../lib/supabase';

type Group = { id?: string; slug: string; title_tr: string; title_en: string; description_tr?: string | null; description_en?: string | null; emoji: string; modes: string[]; sensitive: boolean; sort: number; active: boolean };
type Pending = { user_id: string; group_id: string; group: string; alias: string | null; requested_at: string; level: number };
type Suggestion = { id: string; title: string; description: string | null; status: string; created_at: string };

export function Groups() {
  const [msg, setMsg] = useState('');
  const { data, reload } = useAsync(async () => ((await supabase.from('community_groups').select('*').order('sort')).data ?? []) as Group[], []);
  const save = async (g: Group) => {
    setMsg('');
    const { error } = g.id ? await supabase.from('community_groups').update(g).eq('id', g.id) : await supabase.from('community_groups').insert(g);
    if (error) setMsg(errText(error));
    reload();
  };
  const pending = useAsync(async () => ((await supabase.rpc('mod_pending_memberships')).data ?? []) as Pending[], []);
  const suggestions = useAsync(async () => ((await supabase.from('group_suggestions').select('*').eq('status', 'pending').order('created_at')).data ?? []) as Suggestion[], []);
  const decide = async (p: Pending, accept: boolean) => {
    const { error } = await supabase.rpc('mod_decide_membership', { p_user: p.user_id, p_group: p.group_id, p_accept: accept });
    if (error) setMsg(errText(error));
    pending.reload();
  };
  const setSuggestion = async (id: string, status: 'accepted' | 'rejected') => {
    const { error } = await supabase.from('group_suggestions').update({ status }).eq('id', id);
    if (error) setMsg(errText(error));
    suggestions.reload();
  };
  return (
    <Page title="Topluluk grupları" actions={<button className="primary" onClick={() => save({ slug: `grup-${Date.now() % 10000}`, title_tr: 'Yeni grup', title_en: 'New group', emoji: '💬', modes: ['cycle', 'ttc', 'pregnancy', 'perimenopause'], sensitive: false, sort: 99, active: false })}>Yeni grup</button>}>
      {msg && <p className="error">{msg}</p>}
      <table>
        <thead><tr><th></th><th>Slug</th><th>TR</th><th>EN</th><th>Açıklama (TR / EN)</th><th>Sıra</th><th>Hassas (CS9)</th><th>Aktif</th></tr></thead>
        <tbody>
          {data?.map((g) => <GroupRow key={g.id} g={g} onSave={save} />)}
        </tbody>
      </table>
      <p className="muted">Hassas gruplarda gönderiler varsayılan olarak anonimdir ve yalnızca L2+ üyeler konu açabilir.</p>

      <h3>Hassas grup katılım istekleri (CS9)</h3>
      {pending.data?.length ? (
        <table>
          <thead><tr><th>Grup</th><th>Takma ad</th><th>Seviye</th><th>İstek</th><th></th></tr></thead>
          <tbody>
            {pending.data.map((p) => (
              <tr key={p.user_id + p.group_id}>
                <td>{p.group}</td><td>{p.alias ?? '—'}</td><td>L{p.level}</td><td>{new Date(p.requested_at).toLocaleString('tr-TR')}</td>
                <td className="row"><button className="primary" onClick={() => decide(p, true)}>Onayla</button><button onClick={() => decide(p, false)}>Reddet</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="muted">Bekleyen istek yok.</p>}

      <h3>Grup önerileri (C4)</h3>
      {suggestions.data?.length ? (
        <table>
          <thead><tr><th>Ad</th><th>Açıklama</th><th>Tarih</th><th></th></tr></thead>
          <tbody>
            {suggestions.data.map((x) => (
              <tr key={x.id}>
                <td>{x.title}</td><td>{x.description ?? '—'}</td><td>{new Date(x.created_at).toLocaleDateString('tr-TR')}</td>
                <td className="row"><button className="primary" onClick={() => setSuggestion(x.id, 'accepted')}>Kabul</button><button onClick={() => setSuggestion(x.id, 'rejected')}>Reddet</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="muted">Bekleyen öneri yok. Kabul edilen öneri için yukarıdan "Yeni grup" ile grubu açın.</p>}
    </Page>
  );
}

function GroupRow({ g, onSave }: { g: Group; onSave: (g: Group) => void }) {
  const [x, setX] = useState(g);
  const dirty = JSON.stringify(x) !== JSON.stringify(g);
  return (
    <tr>
      <td><input style={{ width: 50 }} value={x.emoji} onChange={(e) => setX({ ...x, emoji: e.target.value })} /></td>
      <td><input value={x.slug} onChange={(e) => setX({ ...x, slug: e.target.value })} /></td>
      <td><input value={x.title_tr} onChange={(e) => setX({ ...x, title_tr: e.target.value })} /></td>
      <td><input value={x.title_en} onChange={(e) => setX({ ...x, title_en: e.target.value })} /></td>
      <td>
        <input value={x.description_tr ?? ''} placeholder="TR" onChange={(e) => setX({ ...x, description_tr: e.target.value })} />
        <input value={x.description_en ?? ''} placeholder="EN" onChange={(e) => setX({ ...x, description_en: e.target.value })} />
      </td>
      <td><input style={{ width: 60 }} type="number" value={x.sort} onChange={(e) => setX({ ...x, sort: Number(e.target.value) })} /></td>
      <td><input type="checkbox" style={{ width: 'auto' }} checked={x.sensitive} onChange={(e) => setX({ ...x, sensitive: e.target.checked })} /></td>
      <td className="row">
        <input type="checkbox" style={{ width: 'auto' }} checked={x.active} onChange={(e) => setX({ ...x, active: e.target.checked })} />
        {dirty && <button className="primary" onClick={() => onSave(x)}>Kaydet</button>}
      </td>
    </tr>
  );
}
