import { completedCycle } from '../model';

const periods = [
  { start: '2026-09-01', end: '2026-09-05' },
  { start: '2026-09-29', end: '2026-10-03' },
];

describe('completedCycle (D2/D3)', () => {
  it('returns the finished cycle right after a new period starts', () => {
    const c = completedCycle(periods, [], new Date(2026, 8, 30));
    expect(c).toMatchObject({ start: '2026-09-01', cycleDays: 28, periodDays: 5, allNormal: true });
  });

  it('is hidden a week later', () => {
    expect(completedCycle(periods, [], new Date(2026, 9, 8))).toBeNull();
  });

  it('flags a long period', () => {
    const c = completedCycle([{ start: '2026-09-01', end: '2026-09-10' }, periods[1]], [], new Date(2026, 8, 30));
    expect(c?.periodOk).toBe(false);
    expect(c?.allNormal).toBe(false);
  });
});
