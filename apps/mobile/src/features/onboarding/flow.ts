import { stepsFor, type Answers, type StepId } from './model';

export const STEP_IDS: StepId[] = ['OB3', 'OB4', 'OB5', 'OB5g', 'OB5p', 'OB6', 'OB7', 'OB8', 'OB9'];
export const isStepId = (s: string): s is StepId => (STEP_IDS as string[]).includes(s);

/** Sıradaki ekran: bir sonraki soru ya da "preparing" (OB10). */
export function nextAfter(step: StepId, a: Answers): StepId | 'preparing' {
  const steps = stepsFor(a.mode);
  const i = steps.indexOf(step);
  return i >= 0 && i < steps.length - 1 ? steps[i + 1] : 'preparing';
}

/** İlerleme çubuğu: moda göre toplam adım ve bulunulan sıra. */
export function progressOf(step: StepId, a: Answers) {
  const steps = stepsFor(a.mode);
  return { current: Math.max(1, steps.indexOf(step) + 1), total: steps.length };
}

/** Taslaktan dönüşte gidilecek rota (R1 kaldığı yere dönüş). */
export function resumeRoute(lastStep: string | null): string {
  if (!lastStep || lastStep === 'OB0') return '/onboarding';
  if (lastStep === 'OB1') return '/onboarding/intro';
  if (lastStep === 'OB2') return '/onboarding/consent';
  if (isStepId(lastStep)) return `/onboarding/${lastStep}`;
  return '/onboarding';
}
