import { useState } from 'react';

import { Page, useAsync } from '../components';
import { supabase } from '../lib/supabase';

type Group = { sig: string; sample: string; screen: string | null; n: number; users: number; fatal: number; versions: string[]; platforms: string[]; first_seen: string; last_seen: string };

const fmt = (s: string) => new Date(s).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Uygulama hataları (JS): aynı hata tek satırda gruplanır. Yerel çökmeler Firebase Crashlytics'te. */
export function Errors() {
  const [hours, setHours] = useState(24);
  const q = useAsync(async () => ((await supabase.rpc('error_groups', { p_hours: hours })).data ?? []) as Group[], [hours]);
  return (
    <Page
      title="Hatalar"
      actions={
        <select value={hours} onChange={(e) => setHours(Number(e.target.value))}>
          <option value={24}>Son 24 saat</option>
          <option value={168}>Son 7 gün</option>
          <option value={720}>Son 30 gün</option>
        </select>
      }
    >
      <p className="muted">Yerel (native) çökmeler: Firebase konsolu › Crashlytics. Burada uygulama içi yakalanan hatalar var.</p>
      {q.loading ? (
        <p className="muted">Yükleniyor…</p>
      ) : !q.data?.length ? (
        <p>Bu aralıkta hata yok. 🎉</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Hata</th>
              <th>Ekran</th>
              <th>Adet</th>
              <th>Kişi</th>
              <th>Ölümcül</th>
              <th>Sürüm</th>
              <th>Son</th>
            </tr>
          </thead>
          <tbody>
            {q.data.map((g) => (
              <tr key={g.sig}>
                <td title={g.sample} style={{ maxWidth: 420, wordBreak: 'break-word' }}>{g.sample}</td>
                <td>{g.screen ?? '—'}</td>
                <td><b>{g.n}</b></td>
                <td>{g.users}</td>
                <td>{g.fatal ? <span className="badge red">{g.fatal}</span> : '—'}</td>
                <td>{(g.versions ?? []).filter(Boolean).join(', ')} · {(g.platforms ?? []).filter(Boolean).join('/')}</td>
                <td>{fmt(g.last_seen)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Page>
  );
}
