import { daysBetween, finalize, parseISODate, type Answers } from './model';

export type Saved = { display_name: string | null; mode: string | null };

/** Onboarding cevapları ile mevcut hesaptaki profil farklı mı? (ad ya da mod) */
export function profileDiffers(saved: Saved, a: Answers): boolean {
  const f = finalize(a);
  const name = (f.displayName ?? '').trim();
  return (saved.mode ?? 'cycle') !== f.mode || (!!name && name !== (saved.display_name ?? '').trim());
}

/**
 * Birleşmede çakışan son regl: kurulumda girilen tarih ile hesaptaki bir regl başlangıcı 15 günden yakınsa
 * ikisi birden kalırsa sahte kısa döngü oluşur (ortalamayı ve tahmini bozar). Kullanıcıya hangisinin doğru olduğu sorulur.
 */
export function periodConflict(savedStarts: string[], onboardingLmp: string | null | undefined): string | null {
  if (!onboardingLmp) return null;
  const lmp = parseISODate(onboardingLmp);
  const near = savedStarts
    .filter((s) => s !== onboardingLmp)
    .map((s) => ({ s, d: Math.abs(daysBetween(parseISODate(s), lmp)) }))
    .filter((x) => x.d < 15)
    .sort((a, b) => a.d - b.d);
  return near[0]?.s ?? null;
}
