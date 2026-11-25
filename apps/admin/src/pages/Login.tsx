import { useState } from 'react';

import { useAuth } from '../lib/auth';
import { errText, supabase } from '../lib/supabase';

/** Giriş · ilk kurulum (ekip boşsa ilk doğrulanmış hesap admin olur). */
export function Login() {
  const { session, staff, refresh } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMsg('');
    try {
      await fn();
    } catch (e) {
      setMsg(errText(e));
    } finally {
      setBusy(false);
    }
  };

  if (session && !session.user.is_anonymous && !staff) {
    return (
      <div className="login card form">
        <h1>Yetki yok</h1>
        <p className="muted">{session.user.email} hesabının panel rolü yok. Bir admin'den rol iste.</p>
        <p className="muted">İlk kurulumsa (ekip henüz boş) kendini admin yapabilirsin:</p>
        <label>
          Görünen ad
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <button
          className="primary"
          disabled={busy || name.trim().length < 2}
          onClick={() =>
            run(async () => {
              const { error } = await supabase.rpc('claim_first_admin', { p_display_name: name.trim() });
              if (error) throw error;
              await refresh();
            })
          }
        >
          İlk admin ol
        </button>
        {msg && <p className="error">{msg}</p>}
        <button onClick={() => supabase.auth.signOut()}>Çıkış</button>
      </div>
    );
  }

  return (
    <form
      className="login card form"
      onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
          if (error) throw error;
        });
      }}
    >
      <h1>FemmeCare Panel</h1>
      <label>
        E-posta
        <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </label>
      <label>
        Şifre
        <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </label>
      <button className="primary" disabled={busy}>
        Giriş yap
      </button>
      {msg && <p className="error">{msg}</p>}
      <p className="muted">Hesabı uygulamadan (e-posta ile) oluştur, sonra burada giriş yap.</p>
    </form>
  );
}
