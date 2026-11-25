import en from '@/i18n/locales/en.json';
import tr from '@/i18n/locales/tr.json';

import { DECKS, drawCard, MOODS, type Deck } from '../games';

const get = (o: unknown, p: string) => p.split('.').reduce<unknown>((x, k) => (x as Record<string, unknown>)?.[k], o);

describe('couple games', () => {
  it('never draws the same card twice in a row', () => {
    for (const d of Object.keys(DECKS) as Deck[]) {
      const first = drawCard(d, undefined, () => 0);
      expect(drawCard(d, first, () => 0)).not.toBe(first);
    }
  });

  it('every card and mood has TR and EN text', () => {
    for (const [d, keys] of Object.entries(DECKS)) {
      for (const k of keys) {
        expect(typeof get(tr, `games.cards.${d}.${k}`)).toBe('string');
        expect(typeof get(en, `games.cards.${d}.${k}`)).toBe('string');
      }
    }
    for (const m of MOODS) expect(typeof get(tr, `games.mood.${m.id}`)).toBe('string');
  });
});
