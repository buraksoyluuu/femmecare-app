import { useState } from 'react';

import { Page, useAsync } from '../components';
import { errText, supabase } from '../lib/supabase';
import { MODES } from './Articles';

type Prompt = { id?: string; locale: 'tr' | 'en'; modes: string[]; text: string; sort: number; active: boolean };

/** LQ1–LQ4: Luna soru önerileri. */
export function Prompts() {
  const [msg, setMsg] = useState('');
  const [draft, setDraft] = useState<Prompt>({ locale: 'tr', modes: ['cycle'], text: '', sort: 10, active: true });
  const { data, reload } = useAsync(async () => ((await supabase.from('luna_prompts').select('*').order('locale').order('sort')).data ?? []) as Prompt[], []);
  const run = async (p: PromiseLike<{ error: unknown }>) => {
    setMsg('');
    const { error } = await p;
    if (error) setMsg(errText(error));
    reload();
  };
  return (
    <Page title="Luna soru önerileri">
      {msg && <p className="error">{msg}</p>}
      <div className="card form" style={{ marginBottom: 16 }}>
        <div className="row">
          <select style={{ width: 90 }} value={draft.locale} onChange={(e) => setDraft({ ...draft, locale: e.target.value as 'tr' | 'en' })}><option value="tr">TR</option><option value="en">EN</option></select>
          <input style={{ flex: 1 }} placeholder="Soru metni" maxLength={120} value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} />
          <select style={{ width: 160 }} value={draft.modes[0]} onChange={(e) => setDraft({ ...draft, modes: [e.target.value] })}>{MODES.map((m) => <option key={m}>{m}</option>)}</select>
          <button className="primary" disabled={draft.text.trim().length < 3} onClick={() => run(supabase.from('luna_prompts').insert({ ...draft, text: draft.text.trim() })).then(() => setDraft({ ...draft, text: '' }))}>Ekle</button>
        </div>
      </div>
      <table>
        <thead><tr><th>Dil</th><th>Metin</th><th>Modlar</th><th>Sıra</th><th>Aktif</th><th></th></tr></thead>
        <tbody>
          {data?.map((p) => (
            <tr key={p.id}>
              <td>{p.locale.toUpperCase()}</td><td>{p.text}</td><td>{p.modes.join(', ')}</td><td>{p.sort}</td>
              <td><input type="checkbox" style={{ width: 'auto' }} checked={p.active} onChange={(e) => run(supabase.from('luna_prompts').update({ active: e.target.checked }).eq('id', p.id!))} /></td>
              <td><button className="danger" onClick={() => confirm('Silinsin mi?') && run(supabase.from('luna_prompts').delete().eq('id', p.id!))}>Sil</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </Page>
  );
}
