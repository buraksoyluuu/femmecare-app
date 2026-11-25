import DOMPurify from 'dompurify';
import { marked } from 'marked';

/** Mobil okuyucunun desteklediği alt küme: # / ## başlık, paragraf, - liste, **kalın**. */
export function previewHtml(md: string): string {
  return DOMPurify.sanitize(marked.parse(md, { async: false }) as string, {
    ALLOWED_TAGS: ['h1', 'h2', 'p', 'ul', 'li', 'strong', 'b', 'em', 'br'],
  });
}

const SUPPORTED = /^(#{1,2} |- |\* |\s*$)/;
/** Mobilde görünmeyecek işaretlemeleri uyar. */
export function unsupportedLines(md: string): number[] {
  return md
    .split('\n')
    .map((l, i) => ({ l, i }))
    .filter(({ l }) => /^(#{3,}|>|\d+\. |```|\||!\[)/.test(l) || (/\[[^\]]+\]\([^)]+\)/.test(l) && !SUPPORTED.test(l)))
    .map(({ i }) => i + 1);
}

export function slugify(s: string): string {
  const map: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', İ: 'i' };
  return s
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşüİ]/g, (c) => map[c] ?? c)
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function readMinutes(md: string): number {
  return Math.max(1, Math.round(md.split(/\s+/).filter(Boolean).length / 200));
}
