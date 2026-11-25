import { useState } from 'react';

import { Page } from '../components';
import { errText, supabase } from '../lib/supabase';

/** Destek: PRO hediye / geri alma. Kişisel sağlık verisi panelde gösterilmez. */
export function Users() {
  const [email, setEmail] = useState('');
  const [days, setDays] = useState('30');
  const [msg, setMsg] = useState('');
  const grant = async (d: number | null) => {
    setMsg('');
    const { data, error } = await supabase.rpc('admin_grant_pro', { p_email: email.trim(), p_days: d });
    if (error) return setMsg(errText(error));
    setMsg((data as { ok: boolean }).ok ? 'Tamam.' : 'Bu e-postaya ait hesap bulunamadı.');
  };
  return (
    <Page title="Kullanıcılar & PRO">
      <div className="card form" style={{ maxWidth: 520 }}>
        <label>Hesap e-postası<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Süre (gün)<input type="number" min={1} value={days} onChange={(e) => setDays(e.target.value)} /></label>
        <div className="row">
          <button className="primary" disabled={!email || !Number(days)} onClick={() => grant(Number(days))}>Süreli PRO ver</button>
          <button disabled={!email} onClick={() => grant(null)}>Süresiz</button>
          <button className="danger" disabled={!email} onClick={() => grant(0)}>Hediye PRO'yu kaldır</button>
        </div>
        {msg && <p className={msg === 'Tamam.' ? 'muted' : 'error'}>{msg}</p>}
        <p className="muted">Mağaza abonelikleri RevenueCat üzerinden otomatik işlenir; burada yalnızca hediye/destek hakları yönetilir. Partneri olan kullanıcıda PRO iki kişiyi kapsar.</p>
      </div>
    </Page>
  );
}
