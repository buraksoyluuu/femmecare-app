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

import { periToday } from '../peri';

describe('periToday (PM1)', () => {
  const at = (d: number, h: number) => new Date(2026, 10, d, h, 0).toISOString();
  const today = new Date(2026, 10, 20, 18, 0);
  const ev = [
    { kind: 'hot_flash', at: at(20, 9), intensity: 2, trigger_tag: 'coffee' },
    { kind: 'hot_flash', at: at(20, 14), intensity: 1, trigger_tag: 'coffee,heat' },
    { kind: 'hot_flash', at: at(19, 15), intensity: 3, trigger_tag: 'stress' },
    { kind: 'hot_flash', at: at(18, 14), intensity: 2, trigger_tag: null },
    { kind: 'hot_flash', at: at(17, 16), intensity: 2, trigger_tag: 'coffee' },
    { kind: 'sleep_check', at: at(20, 8), intensity: 2, trigger_tag: null, quality: 3 },
  ];
  it('counts today vs yesterday and finds the afternoon pattern', () => {
    const s = periToday(ev, today);
    expect(s.todayCount).toBe(2);
    expect(s.diff).toBe(1);
    expect(s.afternoonPct).toBe(80);
    expect(s.triggers[0]).toEqual({ tag: 'coffee', pct: 60 });
    expect(s.nights[6]).toMatchObject({ sweat: true, quality: 3 });
  });
});
