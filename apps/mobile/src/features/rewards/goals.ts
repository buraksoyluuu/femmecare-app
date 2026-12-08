/** Seri ödül yolu (LW1/LW2): sıradaki hedef ve açılacak öğe. */
export const STREAK_GOALS = [
  { days: 3, item: 'hoodie' },
  { days: 7, item: 'crown' },
] as const;


/** B-41: Seri kutlaması her kayıtta değil, yalnızca kilometre taşlarında ya da yeni rozette çıkar. */
export const STREAK_MILESTONES = [1, 3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365] as const;
export function shouldCelebrate(streak: number, newBadges: readonly string[]): boolean {
  if (newBadges.length > 0) return true;
  return (STREAK_MILESTONES as readonly number[]).includes(streak) || (streak > 365 && streak % 100 === 0);
}
