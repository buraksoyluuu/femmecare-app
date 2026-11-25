import type { Story } from '@/types/database';

import { groupStories } from '../stories';
import { parseInline, parseMarkdown } from '../markdown';

describe('markdown', () => {
  it('başlık, paragraf, liste ve kalın', () => {
    const b = parseMarkdown('# Başlık\n\nİlk satır\ndevamı **önemli** kısım.\n\n- bir\n- **iki**\n\n## Alt');
    expect(b).toEqual([
      { type: 'h1', spans: [{ text: 'Başlık', bold: false }] },
      { type: 'p', spans: [{ text: 'İlk satır devamı ', bold: false }, { text: 'önemli', bold: true }, { text: ' kısım.', bold: false }] },
      { type: 'ul', items: [[{ text: 'bir', bold: false }], [{ text: 'iki', bold: true }]] },
      { type: 'h2', spans: [{ text: 'Alt', bold: false }] },
    ]);
  });
  it('HTML etiketi düz metin kalır', () => {
    expect(parseInline('<script>x</script>')).toEqual([{ text: '<script>x</script>', bold: false }]);
  });
  it('boş gövde boş liste', () => expect(parseMarkdown('\n\n')).toEqual([]));
});

const S = (id: string, topic: string): Story => ({
  id,
  topic,
  locale: 'tr',
  modes: ['cycle'],
  title: id,
  slides: [{ text: 'x' }],
  article_id: null,
  sort: 0,
  approved_by: 'Dr',
  published_at: '2026-11-01',
});

describe('story şeridi', () => {
  it('"Senin için" başta, okunmamış konular okunanlardan önce, ilk okunmamış story açılır', () => {
    const g = groupStories([S('a', 'pms'), S('b', 'nutrition'), S('c', 'nutrition'), S('d', 'forYou')], new Set(['a', 'b']));
    expect(g.map((x) => x.topic)).toEqual(['forYou', 'nutrition', 'pms']);
    expect(g.find((x) => x.topic === 'nutrition')!.firstUnread.id).toBe('c');
    expect(g.find((x) => x.topic === 'pms')!.unread).toBe(false);
  });
});
