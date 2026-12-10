import { nextUnreadStory } from '../stories';

const s = (id: string, topic: string) => ({ id, topic }) as never;

describe('nextUnreadStory (B-18)', () => {
  const list = [s('a1', 'pms'), s('a2', 'pms'), s('f1', 'forYou'), s('f2', 'forYou')];
  it('"Senin için" önce, ilk okunmamış', () => {
    expect(nextUnreadStory(list, new Set(['f1']))?.id).toBe('f2');
  });
  it('Senin için bittiyse sıradaki konunun okunmamışı', () => {
    expect(nextUnreadStory(list, new Set(['f1', 'f2', 'a1']))?.id).toBe('a2');
  });
  it('hepsi okunduysa ilk hikâye, boş listede undefined', () => {
    expect(nextUnreadStory(list, new Set(['f1', 'f2', 'a1', 'a2']))?.id).toBe('f1');
    expect(nextUnreadStory([], new Set())).toBeUndefined();
  });
});
