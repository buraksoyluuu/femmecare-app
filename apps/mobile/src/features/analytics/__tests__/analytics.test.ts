import { ALLOWED_PARAMS, clean, RESERVED } from '../index';

test('Firebase ayrılmış parametreleri gönderilmez (iOS çökmesi: "items" sayı)', () => {
  for (const r of RESERVED) expect(ALLOWED_PARAMS.has(r)).toBe(false);
  expect(clean({ items: 3, item_count: 3 } as never)).toEqual({ item_count: 3 });
});
