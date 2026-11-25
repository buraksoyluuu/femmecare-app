import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { fmt, Page, Status } from '../components';
import { useAuth } from '../lib/auth';
import { previewHtml, readMinutes, slugify, unsupportedLines } from '../lib/markdown';
import { can, errText, supabase } from '../lib/supabase';
import { CATEGORIES, MODES } from './Articles';

type Article = {
  id?: string; slug: string; locale: 'tr' | 'en'; category: string; modes: string[]; title: string; summary: string | null;
  body: string; read_minutes: number | null; cover_emoji: string | null; status: string;
  approved_by?: string | null; approved_at?: string | null; published_at?: string | null;
};
const EMPTY: Article = { slug: '', locale: 'tr', category: 'cycle', modes: MODES, title: '', summary: '', body: '', read_minutes: null, cover_emoji: '📖', status: 'draft' };

export function ArticleEdit() {
  const { id } = useParams();
  const isNew = id === 'new';
  const nav = useNavigate();
  const { staff } = useAuth();
  const [a, setA] = useState<Article>(EMPTY);
  const [saved, setSaved] = useState<Article | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const editor = can(staff, 'editor');
  const expert = staff?.role === 'expert' || staff?.role === 'admin';

  useEffect(() => {
    if (isNew) return;
    supabase.from('articles').select('*').eq('id', id!).single().then(({ data, error }) => {
      if (error) setMsg(errText(error));
      else { setA(data as Article); setSaved(data as Article); }
    });
  }, [id, isNew]);

  const set = <K extends keyof Article>(k: K, v: Article[K]) => setA((x) => ({ ...x, [k]: v }));
  const dirty = JSON.stringify(a) !== JSON.stringify(saved);

  const save = async (patch: Partial<Article> = {}) => {
    setBusy(true); setMsg('');
    const row = { ...a, ...patch, slug: a.slug || slugify(a.title), read_minutes: a.read_minutes || readMinutes(a.body), summary: a.summary || null };
    const { approved_by: _ab, approved_at: _aa, published_at: _pa, ...writable } = row;
    void _ab; void _aa; void _pa;
    const q = isNew ? supabase.from('articles').insert(writable).select().single() : supabase.from('articles').update(writable).eq('id', id!).select().single();
    const { data, error } = await q;
    setBusy(false);
    if (error) return setMsg(errText(error));
    setA(data as Article); setSaved(data as Article);
    if (isNew) nav(`/articles/${(data as Article).id}`, { replace: true });
    setMsg('Kaydedildi.');
  };

  const approve = async (on: boolean) => {
    setBusy(true); setMsg('');
    const { data, error } = await supabase.from('articles').update({ approved_at: on ? new Date().toISOString() : null }).eq('id', id!).select().single();
    setBusy(false);
    if (error) return setMsg(errText(error));
    setA(data as Article); setSaved(data as Article);
  };

  const warnLines = unsupportedLines(a.body);

  return (
    <Page
      title={isNew ? 'Yeni makale' : a.title || 'Makale'}
      actions={<>{!isNew && <Status s={a.status} />}<button onClick={() => nav('/articles')}>Listeye dön</button></>}
    >
      <div className="split">
        <div className="card form">
          <label>Başlık<input value={a.title} onChange={(e) => set('title', e.target.value)} disabled={!editor} maxLength={140} /></label>
          <div className="row">
            <label style={{ flex: 2 }}>Slug<input value={a.slug} placeholder={slugify(a.title)} onChange={(e) => set('slug', slugify(e.target.value))} disabled={!editor} /></label>
            <label style={{ flex: 1 }}>Dil<select value={a.locale} onChange={(e) => set('locale', e.target.value as 'tr' | 'en')} disabled={!editor}><option value="tr">TR</option><option value="en">EN</option></select></label>
            <label style={{ flex: 1 }}>Kapak<input value={a.cover_emoji ?? ''} onChange={(e) => set('cover_emoji', e.target.value)} disabled={!editor} maxLength={4} /></label>
          </div>
          <div className="row">
            <label style={{ flex: 1 }}>Kategori<select value={a.category} onChange={(e) => set('category', e.target.value)} disabled={!editor}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label style={{ flex: 1 }}>Okuma (dk)<input type="number" min={1} max={60} value={a.read_minutes ?? ''} placeholder={String(readMinutes(a.body))} onChange={(e) => set('read_minutes', e.target.value ? Number(e.target.value) : null)} disabled={!editor} /></label>
          </div>
          <div className="row">
            {MODES.map((m) => (
              <label key={m} className="row" style={{ display: 'flex', fontWeight: 500 }}>
                <input type="checkbox" style={{ width: 'auto' }} checked={a.modes.includes(m)} disabled={!editor}
                  onChange={(e) => set('modes', e.target.checked ? [...a.modes, m] : a.modes.filter((x) => x !== m))} />
                {m}
              </label>
            ))}
          </div>
          <label>Özet<textarea style={{ minHeight: 60 }} maxLength={300} value={a.summary ?? ''} onChange={(e) => set('summary', e.target.value)} disabled={!editor} /></label>
          <label>Metin (Markdown: # başlık, ## alt başlık, - liste, **kalın**)<textarea style={{ minHeight: 320, fontFamily: 'ui-monospace, monospace' }} value={a.body} onChange={(e) => set('body', e.target.value)} disabled={!editor} /></label>
          {warnLines.length > 0 && <p className="warn">Mobil okuyucu bu satırlardaki işaretlemeyi göstermez: {warnLines.join(', ')}</p>}
          {a.approved_at && dirty && <p className="warn">Kaydedersen uzman onayı düşer ve içerik yayından çekilir.</p>}
          <div className="row end">
            {editor && <button className="primary" disabled={busy || !a.title || !a.body || !dirty} onClick={() => save()}>Kaydet</button>}
            {editor && !isNew && a.status === 'draft' && <button disabled={busy || dirty} onClick={() => save({ status: 'review' })}>Onaya gönder</button>}
          </div>
          {msg && <p className={msg === 'Kaydedildi.' ? 'muted' : 'error'}>{msg}</p>}
        </div>

        <div className="form">
          {!isNew && (
            <div className="card form">
              <b>⚕️ Uzman onayı</b>
              {a.approved_at ? <p>✓ {a.approved_by} · {fmt(a.approved_at)}</p> : <p className="muted">Onaylanmadı. Yayın için uzman onayı zorunlu.</p>}
              <div className="row">
                {expert && !a.approved_at && <button className="violet" disabled={busy || dirty} onClick={() => approve(true)}>Tıbbi açıdan onayla</button>}
                {expert && a.approved_at && a.status !== 'published' && <button disabled={busy} onClick={() => approve(false)}>Onayı geri al</button>}
              </div>
              <b>Yayın</b>
              <div className="row">
                {editor && a.status !== 'published' && <button className="primary" disabled={busy || dirty || !a.approved_at} onClick={() => save({ status: 'published' })}>Yayına al</button>}
                {editor && a.status === 'published' && <button disabled={busy} onClick={() => save({ status: 'archived' })}>Yayından kaldır</button>}
                {a.published_at && <span className="muted">Yayında: {fmt(a.published_at)}</span>}
              </div>
            </div>
          )}
          <div className="preview">
            <div className="muted">Önizleme · {a.read_minutes || readMinutes(a.body)} dk okuma</div>
            <h1>{a.cover_emoji} {a.title}</h1>
            {a.summary && <p className="muted">{a.summary}</p>}
            <div dangerouslySetInnerHTML={{ __html: previewHtml(a.body) }} />
          </div>
        </div>
      </div>
    </Page>
  );
}
