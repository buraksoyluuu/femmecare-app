import { copyKey, variantFor } from '../ab';

describe('bildirim A/B (B-19)', () => {
  it('yalnızca test edilen türlerde varyant; kullanıcıya sabit', () => {
    expect(variantFor('u1', 'periodSoon')).toBeNull();
    const v = variantFor('user-123', 'comeback');
    expect(['a', 'b']).toContain(v);
    expect(variantFor('user-123', 'comeback')).toBe(v);
  });
  it('kullanıcılar iki varyanta kabaca eşit dağılır', () => {
    const n = Array.from({ length: 400 }, (_, i) => variantFor(`u-${i}`, 'streak')).filter((x) => x === 'b').length;
    expect(n).toBeGreaterThan(150);
    expect(n).toBeLessThan(250);
  });
  it('kopya anahtarı', () => {
    expect(copyKey('streak', 'b')).toBe('notif.streak.b');
    expect(copyKey('streak', 'a')).toBe('notif.streak');
  });
});
