import { shouldCelebrate } from '../goals';

test('kutlama yalnızca kilometre taşında veya yeni rozette', () => {
  expect(shouldCelebrate(1, [])).toBe(true);
  expect(shouldCelebrate(2, [])).toBe(false);
  expect(shouldCelebrate(3, [])).toBe(true);
  expect(shouldCelebrate(5, [])).toBe(false);
  expect(shouldCelebrate(5, ['stories_5'])).toBe(true);
  expect(shouldCelebrate(7, [])).toBe(true);
  expect(shouldCelebrate(500, [])).toBe(true);
});
