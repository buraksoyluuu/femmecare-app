import { useEffect, useState, type ReactNode } from 'react';

export function Status({ s }: { s: string }) {
  const label: Record<string, string> = {
    draft: 'Taslak', review: 'Onay bekliyor', published: 'Yayında', archived: 'Arşiv',
    pending: 'İncelemede', held: 'Beklemede', removed: 'Kaldırıldı', crisis_hold: 'KRİZ',
  };
  return <span className={`badge ${s}`}>{label[s] ?? s}</span>;
}

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    setLoading(true);
    fn()
      .then((d) => live && (setData(d), setError(null)))
      .catch((e) => live && setError(e))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { data, error, loading, reload: () => setTick((t) => t + 1) };
}

export function Page({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
        <h1>{title}</h1>
        <div className="row">{actions}</div>
      </div>
      {children}
    </>
  );
}

export const fmt = (d?: string | null) => (d ? new Date(d).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
