import { Link, useNavigate } from 'react-router-dom';

import { fmt, Page, Status, useAsync } from '../components';
import { useAuth } from '../lib/auth';
import { can, supabase } from '../lib/supabase';

export const TOPICS = ['forYou', 'period101', 'pms', 'nutrition', 'exercise'];

export function Stories() {
  const { staff } = useAuth();
  const nav = useNavigate();
  const { data, loading, error } = useAsync(async () => {
    const { data, error } = await supabase.from('stories').select('id, topic, locale, title, status, approved_by, published_at, sort, slides').order('topic').order('sort');
    if (error) throw error;
    return data;
  }, []);
  return (
    <Page title="Story'ler" actions={can(staff, 'editor') && <button className="primary" onClick={() => nav('/stories/new')}>Yeni story</button>}>
      {error ? <p className="error">Liste yüklenemedi.</p> : null}
      <table>
        <thead><tr><th>Başlık</th><th>Konu</th><th>Dil</th><th>Slayt</th><th>Durum</th><th>Onay</th><th>Yayın</th></tr></thead>
        <tbody>
          {loading && <tr><td colSpan={7} className="muted">Yükleniyor…</td></tr>}
          {data?.map((s) => (
            <tr key={s.id}>
              <td><Link to={`/stories/${s.id}`}>{s.title}</Link></td>
              <td>{s.topic}</td><td>{s.locale.toUpperCase()}</td><td>{(s.slides as unknown[]).length}</td>
              <td><Status s={s.status} /></td><td>{s.approved_by ?? '—'}</td><td>{fmt(s.published_at)}</td>
            </tr>
          ))}
          {data?.length === 0 && <tr><td colSpan={7} className="muted">Kayıt yok.</td></tr>}
        </tbody>
      </table>
    </Page>
  );
}
