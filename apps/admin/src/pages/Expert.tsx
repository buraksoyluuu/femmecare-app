import { useState } from 'react';

import { fmt, Page, useAsync } from '../components';
import { useAuth } from '../lib/auth';
import { errText, supabase } from '../lib/supabase';

type Q = { id: string; topic: string; body: string; context: Record<string, unknown>; status: string; claimed_by: string | null; answer: string | null; answered_by: string | null; created_at: string; attachments?: string[] };

/** Uzman soruları (PRO, ayda 2). ⚕️ Yanıt muayene yerine geçmez; acil belirti varsa 112'ye yönlendir. */
export function Expert() {
  const { staff } = useAuth();
  const [tab, setTab] = useState<'open' | 'answered'>('open');
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const list = useAsync(async () => {
    const q = supabase.from('expert_questions').select('*').order('created_at', { ascending: tab === 'open' });
    const { data, error } = tab === 'open' ? await q.in('status', ['open', 'claimed']) : await q.eq('status', 'answered').limit(100);
    if (error) throw error;
    return data as Q[];
  }, [tab]);
  const run = async (p: PromiseLike<{ error: unknown }>) => {
    setMsg('');
    const { error } = await p;
    if (error) setMsg(errText(error));
    list.reload();
  };
  const hours = (d: string) => Math.round((Date.now() - new Date(d).getTime()) / 3_600_000);

  return (
    <Page title="Uzman soruları" actions={<><button className={tab === 'open' ? 'primary' : ''} onClick={() => setTab('open')}>Bekleyen</button><button className={tab === 'answered' ? 'primary' : ''} onClick={() => setTab('answered')}>Yanıtlanan</button></>}>
      <p className="notice">Hedef: 48 saat içinde yanıt. Acil belirti görürsen yanıtta 112'ye / acile yönlendir. Teşhis ve ilaç dozu önerme.</p>
      {msg && <p className="error">{msg}</p>}
      <div className="form">
        {list.data?.map((q) => (
          <div key={q.id} className="card form">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="badge">{q.topic}</span>
              <span className={hours(q.created_at) > 48 && q.status !== 'answered' ? 'error' : 'muted'}>{fmt(q.created_at)} · {hours(q.created_at)} sa</span>
            </div>
            <div className="body-cell">{q.body}</div>
            {q.attachments?.length ? <Docs paths={q.attachments} /> : null}
            {Object.keys(q.context ?? {}).length > 0 && <div className="muted">Bağlam: {Object.entries(q.context).filter(([, v]) => v != null).map(([k, v]) => `${k}: ${v}`).join(' · ')}</div>}
            {q.status === 'answered' ? (
              <div className="notice">{q.answered_by}: {q.answer}</div>
            ) : (
              <>
                {q.claimed_by && q.claimed_by !== staff?.user_id && <p className="warn">Başka bir uzman üstlendi.</p>}
                <textarea placeholder="Yanıtın (en az 20 karakter)" value={draft[q.id] ?? ''} onChange={(e) => setDraft({ ...draft, [q.id]: e.target.value })} maxLength={3000} />
                <div className="row end">
                  {!q.claimed_by && <button onClick={() => run(supabase.rpc('expert_claim', { p_id: q.id }))}>Üstlen</button>}
                  <button className="violet" disabled={(draft[q.id] ?? '').trim().length < 20} onClick={() => run(supabase.rpc('expert_answer', { p_id: q.id, p_answer: draft[q.id] }))}>Yanıtla</button>
                </div>
              </>
            )}
          </div>
        ))}
        {list.data?.length === 0 && <p className="muted">Kayıt yok.</p>}
      </div>
    </Page>
  );
}

/** E5/I2: kullanıcının yüklediği belgeler — 10 dk geçerli imzalı bağlantıyla açılır. */
function Docs({ paths }: { paths: string[] }) {
  const open = async (p: string) => {
    const { data, error } = await supabase.storage.from('expert-docs').createSignedUrl(p, 600);
    if (!error && data) window.open(data.signedUrl, '_blank', 'noopener');
  };
  return (
    <div className="row">
      {paths.map((p) => (
        <button key={p} onClick={() => open(p)}>📎 {p.split('/').pop()?.replace(/^\d+-/, '')}</button>
      ))}
    </div>
  );
}
