import { HashRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom';

import { useAsync } from './components';
import { AuthProvider, useAuth } from './lib/auth';
import { can, supabase, type Role } from './lib/supabase';
import { ArticleEdit } from './pages/ArticleEdit';
import { Articles } from './pages/Articles';
import { Dashboard } from './pages/Dashboard';
import { Errors } from './pages/Errors';
import { Expert } from './pages/Expert';
import { Groups } from './pages/Groups';
import { Login } from './pages/Login';
import { Moderation } from './pages/Moderation';
import { Prompts } from './pages/Prompts';
import { Push } from './pages/Push';
import { Settings } from './pages/Settings';
import { Staff } from './pages/Staff';
import { Stories } from './pages/Stories';
import { StoryEdit } from './pages/StoryEdit';
import { Users } from './pages/Users';

export function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Shell />
      </HashRouter>
    </AuthProvider>
  );
}

const NAV: { to: string; label: string; roles: Role[]; badge?: 'queue' | 'awaiting_approval' | 'expert_open' }[] = [
  { to: '/', label: 'Özet', roles: ['editor', 'expert', 'moderator'] },
  { to: '/articles', label: 'Makaleler', roles: ['editor', 'expert'], badge: 'awaiting_approval' },
  { to: '/stories', label: "Story'ler", roles: ['editor', 'expert'] },
  { to: '/expert', label: 'Uzman soruları', roles: ['expert'], badge: 'expert_open' },
  { to: '/moderation', label: 'Moderasyon', roles: ['moderator'], badge: 'queue' },
  { to: '/groups', label: 'Topluluk grupları', roles: ['admin'] },
  { to: '/prompts', label: 'Luna önerileri', roles: ['editor'] },
  { to: '/push', label: 'Bildirim gönder', roles: ['admin'] },
  { to: '/users', label: 'Kullanıcılar & PRO', roles: ['admin'] },
  { to: '/errors', label: 'Hatalar', roles: ['admin'] },
  { to: '/staff', label: 'Ekip & roller', roles: ['admin'] },
  { to: '/settings', label: 'Uygulama ayarları', roles: ['admin'] },
];

function Shell() {
  const { session, staff, loading } = useAuth();
  const stats = useAsync(async () => (staff ? ((await supabase.rpc('admin_stats')).data as Record<string, number>) : null), [staff?.user_id]);
  if (loading) return <p className="muted" style={{ padding: 40 }}>Yükleniyor…</p>;
  if (!session || session.user.is_anonymous || !staff) return <Login />;

  return (
    <div className="shell">
      <nav className="nav">
        <div className="brand">FemmeCare Panel</div>
        {NAV.filter((n) => can(staff, ...n.roles)).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'}>
            {n.label}
            {n.badge && stats.data?.[n.badge] ? <span className="badge red">{stats.data[n.badge]}</span> : null}
          </NavLink>
        ))}
        <div className="who">
          {staff.display_name} · {staff.role}
          <br />
          <a href="#" onClick={(e) => (e.preventDefault(), void supabase.auth.signOut())}>
            Çıkış
          </a>
        </div>
      </nav>
      <main>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/articles" element={<Articles />} />
          <Route path="/articles/:id" element={<ArticleEdit />} />
          <Route path="/stories" element={<Stories />} />
          <Route path="/stories/:id" element={<StoryEdit />} />
          <Route path="/expert" element={<Expert />} />
          <Route path="/moderation" element={<Moderation />} />
          <Route path="/groups" element={<Groups />} />
          <Route path="/prompts" element={<Prompts />} />
          <Route path="/push" element={<Push />} />
          <Route path="/users" element={<Users />} />
          <Route path="/errors" element={<Errors />} />
          <Route path="/staff" element={<Staff />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  );
}
