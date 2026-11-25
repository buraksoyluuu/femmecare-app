import { useState } from 'react';

import { fmt, Page, useAsync } from '../components';
import { useAuth } from '../lib/auth';
import { errText, supabase, type Role } from '../lib/supabase';

const ROLES: { id: Role; label: string }[] = [
  { id: 'admin', label: 'Admin (her şey)' },
  { id: 'editor', label: 'Editör (içerik yazar/yayınlar)' },
  { id: 'expert', label: 'Uzman (tıbbi onay)' },
  { id: 'moderator', label: 'Moderatör (topluluk)' },
];

export function Staff() {
  const { staff: me } = useAuth();
  const [f, setF] = useState({ email: '', role: 'editor' as Role, name: '', title: '' });
  const [msg, setMsg] = useState('');
  const list = useAsync(async () => ((await supabase.from('staff').select('*').order('created_at')).data ?? []) as {
    user_id: string; role: Role; display_name: string; title: string | null; created_at: string;
  }[], []);
  const add = async () => {
    setMsg('');
    const { error } = await supabase.rpc('admin_set_staff', { p_email: f.email.trim(), p_role: f.role, p_display_name: f.name.trim(), p_title: f.title.trim() || null });
    if (error) return setMsg(/not found/.test(String(error.message)) ? 'Bu e-postaya ait doğrulanmış hesap yok. Önce uygulamadan hesap açmalı.' : errText(error));
    setF({ ...f, email: '', name: '', title: '' });
    list.reload();
  };
  return (
    <Page title="Ekip & roller">
      <div className="card form" style={{ marginBottom: 16 }}>
        <div className="row">
          <input style={{ flex: 2 }} type="email" placeholder="E-posta" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <input style={{ flex: 2 }} placeholder="Görünen ad" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <input style={{ flex: 2 }} placeholder="Unvan (uzman için, ör. Op. Dr.)" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <select style={{ flex: 2 }} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })}>{ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select>
          <button className="primary" disabled={!f.email || f.name.trim().length < 2} onClick={add}>Ekle / güncelle</button>
        </div>
        {msg && <p className="error">{msg}</p>}
        <p className="muted">⚕️ Uzman onayında ad ve unvan uygulamada makalenin altında görünür.</p>
      </div>
      <table>
        <thead><tr><th>Ad</th><th>Unvan</th><th>Rol</th><th>Eklendi</th><th></th></tr></thead>
        <tbody>
          {list.data?.map((s) => (
            <tr key={s.user_id}>
              <td>{s.display_name}</td><td>{s.title ?? '—'}</td><td>{s.role}</td><td>{fmt(s.created_at)}</td>
              <td>{s.user_id !== me?.user_id && <button className="danger" onClick={async () => { if (!confirm('Rol kaldırılsın mı?')) return; const { error } = await supabase.rpc('admin_remove_staff', { p_user: s.user_id }); if (error) setMsg(errText(error)); list.reload(); }}>Kaldır</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Page>
  );
}
