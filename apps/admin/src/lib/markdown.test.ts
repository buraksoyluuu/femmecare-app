import { describe, expect, it } from 'vitest';

import { readMinutes, slugify, unsupportedLines } from './markdown';

describe('panel yardımcıları', () => {
  it('Türkçe slug', () => expect(slugify('Regl Ağrısı: Ne Yapmalı?')).toBe('regl-agrisi-ne-yapmali'));
  it('okuma süresi', () => expect(readMinutes('kelime '.repeat(450))).toBe(2));
  it('mobilde desteklenmeyen işaretleme', () => expect(unsupportedLines('# a\n### b\n- c\n> d')).toEqual([2, 4]));
});
