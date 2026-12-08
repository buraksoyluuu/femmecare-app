/** Sürüm karşılaştırma ve güncelleme kararı (saf; test edilir). */
export type VersionPolicy = { min?: string; latest?: string; store_url?: string };
export type UpdateState = 'ok' | 'optional' | 'required';

export function cmpVersion(a: string, b: string): number {
  const pa = a.split('.').map((x) => parseInt(x, 10) || 0);
  const pb = b.split('.').map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d > 0 ? 1 : -1;
  }
  return 0;
}

export function updateState(current: string | null | undefined, p: VersionPolicy | null | undefined): UpdateState {
  if (!current || !p) return 'ok';
  if (p.min && cmpVersion(current, p.min) < 0) return 'required';
  if (p.latest && cmpVersion(current, p.latest) < 0) return 'optional';
  return 'ok';
}
