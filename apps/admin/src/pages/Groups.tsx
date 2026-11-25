import { useState } from 'react';

import { Page, useAsync } from '../components';
import { errText, supabase } from '../lib/supabase';

type Group = { id?: string; slug: string; title_tr: string; title_en: string; emoji: string; modes: string[]; sensitive: boolean; sort: number; active: boolean };

export function Groups() {
  const [msg, setMsg] = useState('');
  const { data, reload } = useAsync(async () => ((await supabase.from('community_groups').select('*').order('sort')).data ?? []) as Group[], []);
  const save = async (g: Group) => {
    setMsg('');
    const { error } = g.id ? await supabase.from('community_groups').update(g).eq('id', g.id) : await supabase.from('community_groups').insert(g);
    if (error) setMsg(errText(error));
    reload();
  };
  return (
    <Page title="Topluluk grupları" actions={<button className="primary" onClick={() => save({ slug: `grup-${Date.now() % 10000}`, title_tr: 'Yeni grup', title_en: 'New group', emoji: '💬', modes: ['cycle', 'ttc', 'pregnancy', 'perimenopause'], sensitive: false, sort: 99, active: false })}>Yeni grup</button>}>
      {msg && <p className="error">{msg}</p>}
      <table>
        <thead><tr><th></th><th>Slug</th><th>TR</th><th>EN</th><th>Sıra</th><th>Hassas (CS9)</th><th>Aktif</th></tr></thead>
        <tbody>
          {data?.map((g) => <GroupRow key={g.id} g={g} onSave={save} />)}
        </tbody>
      </table>
      <p className="muted">Hassas gruplarda gönderiler varsayılan olarak anonimdir ve yalnızca L2+ üyeler konu açabilir.</p>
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
      <td><input style={{ width: 60 }} type="number" value={x.sort} onChange={(e) => setX({ ...x, sort: Number(e.target.value) })} /></td>
      <td><input type="checkbox" style={{ width: 'auto' }} checked={x.sensitive} onChange={(e) => setX({ ...x, sensitive: e.target.checked })} /></td>
      <td className="row">
        <input type="checkbox" style={{ width: 'auto' }} checked={x.active} onChange={(e) => setX({ ...x, active: e.target.checked })} />
        {dirty && <button className="primary" onClick={() => onSave(x)}>Kaydet</button>}
      </td>
    </tr>
  );
}
