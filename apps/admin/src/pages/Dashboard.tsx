import { Link } from 'react-router-dom';

import { Page, useAsync } from '../components';
import { supabase } from '../lib/supabase';

const CARDS: { k: string; label: string; to?: string; alert?: boolean }[] = [
  { k: 'crisis_open', label: 'Açık kriz alarmı', to: '/moderation', alert: true },
  { k: 'queue', label: 'Moderasyon kuyruğu', to: '/moderation' },
  { k: 'reports_open', label: 'Açık şikâyet', to: '/moderation' },
  { k: 'appeals', label: 'Bekleyen itiraz', to: '/moderation' },
  { k: 'expert_open', label: 'Yanıt bekleyen uzman sorusu', to: '/expert' },
  { k: 'awaiting_approval', label: 'Uzman onayı bekleyen', to: '/articles' },
  { k: 'published', label: 'Yayında makale', to: '/articles' },
  { k: 'users', label: 'Toplam kullanıcı' },
  { k: 'accounts', label: 'Hesaplı kullanıcı' },
  { k: 'active_7d', label: 'Son 7 gün kayıt giren' },
  { k: 'pro', label: 'PRO' },
];

export function Dashboard() {
  const { data, error } = useAsync(async () => {
    const { data, error } = await supabase.rpc('admin_stats');
    if (error) throw error;
    return data as Record<string, number>;
  }, []);
  return (
    <Page title="Özet">
      {error ? <p className="error">Özet yüklenemedi.</p> : null}
      <div className="grid">
        {CARDS.map((c) => {
          const v = data?.[c.k] ?? '…';
          const inner = (
            <div className={`card stat ${c.alert && Number(v) > 0 ? 'alert' : ''}`}>
              <b>{v}</b>
              <span>{c.label}</span>
            </div>
          );
          return c.to ? (
            <Link key={c.k} to={c.to}>
              {inner}
            </Link>
          ) : (
            <div key={c.k}>{inner}</div>
          );
        })}
      </div>
      <p className="muted" style={{ marginTop: 20 }}>
        ⚕️ Yayındaki her içerik uzman onaylıdır; onaydan sonra metin değişirse içerik otomatik olarak yayından çekilir.
      </p>
    </Page>
  );
}
