import { collection, KEGEL, kegelStart, kegelTick, monthOf, stageFor } from '../weeks';

describe('weeks', () => {
  it('maps weeks to stages and months', () => {
    expect(stageFor(2).id).toBe('s1');
    expect(stageFor(24).id).toBe('s6');
    expect(stageFor(45).id).toBe('s10');
    expect(monthOf(24)).toBe(6);
    expect(monthOf(40)).toBe(10);
  });

  it('builds the fruit collection with a next-week countdown', () => {
    const c = collection(10, 4);
    expect(c.find((x) => x.week === 10)?.state).toBe('open');
    expect(c.find((x) => x.week === 11)).toMatchObject({ state: 'next', daysLeft: 3 });
    expect(c.find((x) => x.week === 12)?.state).toBe('locked');
  });
});

describe('kegel', () => {
  it('runs 3 sets x 10 reps and finishes', () => {
    let s = kegelStart();
    let ticks = 0;
    while (s.phase !== 'done' && ticks < 10_000) {
      s = kegelTick(s);
      ticks++;
    }
    const expected = KEGEL.sets * KEGEL.reps * (KEGEL.squeeze + KEGEL.release) + (KEGEL.sets - 1) * KEGEL.restBetweenSets;
    expect(s.phase).toBe('done');
    expect(s.elapsed).toBe(expected);
  });

  it('switches squeeze → release after 5 seconds', () => {
    let s = kegelStart();
    for (let i = 0; i < KEGEL.squeeze; i++) s = kegelTick(s);
    expect(s.phase).toBe('release');
    expect(s.rep).toBe(1);
  });
});
