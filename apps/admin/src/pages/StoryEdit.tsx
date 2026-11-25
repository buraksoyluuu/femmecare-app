import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { fmt, Page, Status, useAsync } from '../components';
import { useAuth } from '../lib/auth';
import { can, errText, supabase } from '../lib/supabase';
import { MODES } from './Articles';
import { TOPICS } from './Stories';

type Slide = { text: string; emoji?: string; bg?: string };
type Story = {
  id?: string; topic: string; locale: 'tr' | 'en'; modes: string[]; title: string; slides: Slide[]; article_id: string | null;
  sort: number; status: string; approved_by?: string | null; approved_at?: string | null; published_at?: string | null;
};
const EMPTY: Story = { topic: 'forYou', locale: 'tr', modes: MODES, title: '', slides: [{ text: '', emoji: '✨' }], article_id: null, sort: 0, status: 'draft' };
const BGS = ['#EFE7FD', '#FDE9EC', '#E8EAFD', '#E5F5EC', '#FFF3D6'];

export function StoryEdit() {
  const { id } = useParams();
  const isNew = id === 'new';
  const nav = useNavigate();
  const { staff } = useAuth();
  const [s, setS] = useState<Story>(EMPTY);
  const [saved, setSaved] = useState<Story | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const editor = can(staff, 'editor');
  const expert = staff?.role === 'expert' || staff?.role === 'admin';
  const articles = useAsync(async () => (await supabase.from('articles').select('id, title, locale').eq('locale', s.locale).order('title')).data ?? [], [s.locale]);

  useEffect(() => {
    if (isNew) return;
    supabase.from('stories').select('*').eq('id', id!).single().then(({ data, error }) => {
      if (error) setMsg(errText(error));
      else { setS(data as Story); setSaved(data as Story); }
    });
  }, [id, isNew]);

  const dirty = JSON.stringify(s) !== JSON.stringify(saved);
  const set = <K extends keyof Story>(k: K, v: Story[K]) => setS((x) => ({ ...x, [k]: v }));
  const setSlide = (i: number, p: Partial<Slide>) => set('slides', s.slides.map((x, j) => (j === i ? { ...x, ...p } : x)));

  const write = async (patch: Partial<Story>) => {
    setBusy(true); setMsg('');
    const { approved_by: _a, approved_at: _b, published_at: _c, ...row } = { ...s, ...patch };
    void _a; void _b; void _c;
    const clean = { ...row, slides: row.slides.filter((x) => x.text.trim()).map((x) => ({ ...x, text: x.text.trim() })) };
    const q = isNew ? supabase.from('stories').insert(clean).select().single() : supabase.from('stories').update(clean).eq('id', id!).select().single();
    const { data, error } = await q;
    setBusy(false);
    if (error) return setMsg(errText(error));
    setS(data as Story); setSaved(data as Story);
    if (isNew) nav(`/stories/${(data as Story).id}`, { replace: true });
  };
  const approve = async (on: boolean) => {
    setBusy(true);
    const { data, error } = await supabase.from('stories').update({ approved_at: on ? new Date().toISOString() : null }).eq('id', id!).select().single();
    setBusy(false);
    if (error) return setMsg(errText(error));
    setS(data as Story); setSaved(data as Story);
  };

  return (
    <Page title={isNew ? 'Yeni story' : s.title} actions={<>{!isNew && <Status s={s.status} />}<button onClick={() => nav('/stories')}>Listeye dön</button></>}>
      <div className="split">
        <div className="card form">
          <label>Başlık<input value={s.title} onChange={(e) => set('title', e.target.value)} disabled={!editor} /></label>
          <div className="row">
            <label style={{ flex: 1 }}>Konu<select value={s.topic} onChange={(e) => set('topic', e.target.value)} disabled={!editor}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label style={{ flex: 1 }}>Dil<select value={s.locale} onChange={(e) => set('locale', e.target.value as 'tr' | 'en')} disabled={!editor}><option value="tr">TR</option><option value="en">EN</option></select></label>
            <label style={{ flex: 1 }}>Sıra<input type="number" value={s.sort} onChange={(e) => set('sort', Number(e.target.value))} disabled={!editor} /></label>
          </div>
          <div className="row">
            {MODES.map((m) => (
              <label key={m} className="row" style={{ display: 'flex', fontWeight: 500 }}>
                <input type="checkbox" style={{ width: 'auto' }} checked={s.modes.includes(m)} disabled={!editor}
                  onChange={(e) => set('modes', e.target.checked ? [...s.modes, m] : s.modes.filter((x) => x !== m))} />{m}
              </label>
            ))}
          </div>
          <label>"Devamını oku" makalesi
            <select value={s.article_id ?? ''} onChange={(e) => set('article_id', e.target.value || null)} disabled={!editor}>
              <option value="">— yok —</option>
              {articles.data?.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
            </select>
          </label>
          {s.slides.map((sl, i) => (
            <div className="slide" key={i}>
              <div className="row">
                <b>Slayt {i + 1}</b>
                <input style={{ width: 70 }} value={sl.emoji ?? ''} onChange={(e) => setSlide(i, { emoji: e.target.value })} disabled={!editor} maxLength={4} />
                <select style={{ width: 130 }} value={sl.bg ?? ''} onChange={(e) => setSlide(i, { bg: e.target.value || undefined })} disabled={!editor}>
                  <option value="">Konu rengi</option>{BGS.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
                {editor && s.slides.length > 1 && <button className="danger" onClick={() => set('slides', s.slides.filter((_, j) => j !== i))}>Sil</button>}
              </div>
              <textarea style={{ minHeight: 70 }} maxLength={280} value={sl.text} onChange={(e) => setSlide(i, { text: e.target.value })} disabled={!editor} />
              <span className="muted">{sl.text.length}/280</span>
            </div>
          ))}
          {editor && s.slides.length < 10 && <button onClick={() => set('slides', [...s.slides, { text: '' }])}>+ Slayt ekle</button>}
          <div className="row end">
            {editor && <button className="primary" disabled={busy || !dirty || !s.title || !s.slides.some((x) => x.text.trim())} onClick={() => write({})}>Kaydet</button>}
            {editor && !isNew && s.status === 'draft' && <button disabled={busy || dirty} onClick={() => write({ status: 'review' })}>Onaya gönder</button>}
          </div>
          {msg && <p className="error">{msg}</p>}
        </div>
        <div className="form">
          {!isNew && (
            <div className="card form">
              <b>⚕️ Uzman onayı</b>
              {s.approved_at ? <p>✓ {s.approved_by} · {fmt(s.approved_at)}</p> : <p className="muted">Onaylanmadı.</p>}
              <div className="row">
                {expert && !s.approved_at && <button className="violet" disabled={busy || dirty} onClick={() => approve(true)}>Tıbbi açıdan onayla</button>}
                {editor && s.status !== 'published' && <button className="primary" disabled={busy || dirty || !s.approved_at} onClick={() => write({ status: 'published' })}>Yayına al</button>}
                {editor && s.status === 'published' && <button disabled={busy} onClick={() => write({ status: 'archived' })}>Yayından kaldır</button>}
              </div>
            </div>
          )}
          {s.slides.map((sl, i) => (
            <div key={i} className="card" style={{ background: sl.bg ?? '#EFE7FD', minHeight: 140, display: 'grid', placeItems: 'center', textAlign: 'center' }}>
              <div style={{ fontSize: 36 }}>{sl.emoji}</div>
              <div style={{ fontWeight: 700 }}>{sl.text || '…'}</div>
            </div>
          ))}
        </div>
      </div>
    </Page>
  );
}
