/** B-19: A/B metin testi yapılan bildirim türleri. Varyant kullanıcıya sabit (id karmasından). */
export const AB_KEYS = ['comeback', 'streak', 'lunaAsk'] as const;

export function variantFor(userId: string | null | undefined, key: string): 'a' | 'b' | null {
  if (!(AB_KEYS as readonly string[]).includes(key)) return null;
  if (!userId) return 'a';
  let h = 0;
  for (const ch of userId + key) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h) % 2 === 0 ? 'a' : 'b';
}

/** i18n anahtarı: b varyantı notif.<key>.b.title/body. */
export function copyKey(key: string, variant: 'a' | 'b' | null) {
  return variant === 'b' ? `notif.${key}.b` : `notif.${key}`;
}
