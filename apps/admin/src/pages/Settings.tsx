import { useState } from 'react';

import { fmt, Page, useAsync } from '../components';
import { errText, supabase } from '../lib/supabase';

type Setting = { key: string; value: Record<string, unknown>; updated_at: string };
const HELP: Record<string, string> = {
  donation: 'Bağış ekranı (PO Kararı 3): aylık rakam + güncelleme tarihi. Sabit sayı yok; boşsa ekranda rakam gösterilmez.',
  luna_limits: 'Ücretsiz Luna: günlük soru, karakter sınırı, günlük video bonusu (PO Kararı 2).',
  ads: 'Reklam (yalnızca ücretsiz): ilk N gün yok, günde en fazla N. Sağlık verisi reklam için kullanılmaz.',
  paywall: 'Tam ekran paywall sıklık sınırları; hassas akışlarda hiç gösterilmez.',
};

export function Settings() {
  const { data, reload } = useAsync(async () => ((await supabase.from('app_settings').select('*').order('key')).data ?? []) as Setting[], []);
  return (
    <Page title="Uygulama ayarları">
      <div className="form">{data?.map((s) => <SettingCard key={s.key} s={s} onSaved={reload} />)}</div>
    </Page>
  );
}

function SettingCard({ s, onSaved }: { s: Setting; onSaved: () => void }) {
  const [v, setV] = useState<Record<string, unknown>>(s.value);
  const [msg, setMsg] = useState('');
  const dirty = JSON.stringify(v) !== JSON.stringify(s.value);
  const save = async () => {
    const value = s.key === 'donation' ? { ...v, as_of: new Date().toISOString().slice(0, 10) } : v;
    const { error } = await supabase.from('app_settings').update({ value }).eq('key', s.key);
    setMsg(error ? errText(error) : '');
    if (!error) onSaved();
  };
  return (
    <div className="card form">
      <div className="row" style={{ justifyContent: 'space-between' }}><b>{s.key}</b><span className="muted">{fmt(s.updated_at)}</span></div>
      <p className="muted">{HELP[s.key]}</p>
      <div className="grid">
        {Object.entries(v).map(([k, val]) => (
          <label key={k}>
            {k}
            {typeof val === 'boolean' ? (
              <input type="checkbox" style={{ width: 'auto' }} checked={val} onChange={(e) => setV({ ...v, [k]: e.target.checked })} />
            ) : (
              <input
                value={val == null ? '' : String(val)}
                disabled={k === 'as_of'}
                onChange={(e) => {
                  const raw = e.target.value;
                  setV({ ...v, [k]: raw === '' ? null : typeof val === 'number' || (val == null && /^\d+$/.test(raw)) ? Number(raw) : raw });
                }}
              />
            )}
          </label>
        ))}
      </div>
      <div className="row end"><button className="primary" disabled={!dirty} onClick={save}>Kaydet</button></div>
      {msg && <p className="error">{msg}</p>}
    </div>
  );
}
