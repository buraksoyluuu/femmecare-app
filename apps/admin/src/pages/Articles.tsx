import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { fmt, Page, Status, useAsync } from '../components';
import { useAuth } from '../lib/auth';
import { can, supabase } from '../lib/supabase';

export const CATEGORIES = ['cycle', 'pms', 'fertility', 'pregnancy', 'perimenopause', 'relief', 'nutrition', 'exercise', 'mental', 'loss', 'pcos'];
export const MODES = ['cycle', 'ttc', 'pregnancy', 'perimenopause'];

export function Articles() {
  const { staff } = useAuth();
  const nav = useNavigate();
  const [status, setStatus] = useState('');
  const [locale, setLocale] = useState('');
  const { data, error, loading } = useAsync(async () => {
    let q = supabase.from('articles').select('id, slug, locale, category, title, status, approved_by, approved_at, published_at, updated_at').order('updated_at', { ascending: false });
    if (status) q = q.eq('status', status);
    if (locale) q = q.eq('locale', locale);
    const { data, error } = await q;
    if (error) throw error;
    return data;
  }, [status, locale]);

  return (
    <Page title="Makaleler" actions={can(staff, 'editor') && <button className="primary" onClick={() => nav('/articles/new')}>Yeni makale</button>}>
      <div className="row" style={{ marginBottom: 12 }}>
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: 200 }}>
          <option value="">Tüm durumlar</option>
          <option value="draft">Taslak</option>
          <option value="review">Onay bekliyor</option>
          <option value="published">Yayında</option>
          <option value="archived">Arşiv</option>
        </select>
        <select value={locale} onChange={(e) => setLocale(e.target.value)} style={{ width: 140 }}>
          <option value="">TR + EN</option>
          <option value="tr">TR</option>
          <option value="en">EN</option>
        </select>
      </div>
      {error ? <p className="error">Liste yüklenemedi.</p> : null}
      <table>
        <thead>
          <tr><th>Başlık</th><th>Dil</th><th>Kategori</th><th>Durum</th><th>Onay</th><th>Güncellendi</th></tr>
        </thead>
        <tbody>
          {loading && <tr><td colSpan={6} className="muted">Yükleniyor…</td></tr>}
          {data?.map((a) => (
            <tr key={a.id}>
              <td><Link to={`/articles/${a.id}`}>{a.title}</Link><div className="muted">{a.slug}</div></td>
              <td>{a.locale.toUpperCase()}</td>
              <td>{a.category}</td>
              <td><Status s={a.status} /></td>
              <td>{a.approved_by ? <>✓ {a.approved_by}<div className="muted">{fmt(a.approved_at)}</div></> : <span className="muted">—</span>}</td>
              <td>{fmt(a.updated_at)}</td>
            </tr>
          ))}
          {data?.length === 0 && <tr><td colSpan={6} className="muted">Kayıt yok.</td></tr>}
        </tbody>
      </table>
    </Page>
  );
}
