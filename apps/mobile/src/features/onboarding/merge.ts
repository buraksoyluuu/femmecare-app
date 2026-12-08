import { finalize, type Answers } from './model';

export type Saved = { display_name: string | null; mode: string | null };

/** Onboarding cevapları ile mevcut hesaptaki profil farklı mı? (ad ya da mod) */
export function profileDiffers(saved: Saved, a: Answers): boolean {
  const f = finalize(a);
  const name = (f.displayName ?? '').trim();
  return (saved.mode ?? 'cycle') !== f.mode || (!!name && name !== (saved.display_name ?? '').trim());
}
