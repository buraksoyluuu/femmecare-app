import type { LunaBg, LunaColor } from '@/components/fc/lunaSvg';

import type { Unlock } from './api';

/** Luna'nın dolabı v2 (Figma M3): renk ve arka plan da ödülle açılır; ilk gün en az bir seçenek açık. */
export const LUNA_COLOR_OPTIONS: { id: LunaColor; requires: Unlock }[] = [
  { id: 'pink', requires: 'start' },
  { id: 'mint', requires: 'first_log' },
  { id: 'peach', requires: 'stories_5' },
  { id: 'lilac', requires: 'streak_7' },
];

export const LUNA_BG_OPTIONS: { id: LunaBg; requires: Unlock }[] = [
  { id: 'none', requires: 'start' },
  { id: 'rose', requires: 'start' },
  { id: 'lavender', requires: 'start' },
  { id: 'mint', requires: 'first_log' },
  { id: 'sunset', requires: 'streak_3' },
  { id: 'night', requires: 'pro' },
];

export type LunaStyle = { color: LunaColor; bg: LunaBg; home: boolean };
export const DEFAULT_LUNA_STYLE: LunaStyle = { color: 'pink', bg: 'none', home: true };

/** Sunucudaki değeri güvenle okur; bilinmeyen ya da artık kilitli seçenek varsayılana düşer (ör. PRO bitince Gece). */
export function parseLunaStyle(raw: unknown, allowed?: Record<Unlock, boolean>): LunaStyle {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const color = LUNA_COLOR_OPTIONS.find((c) => c.id === o.color);
  const bg = LUNA_BG_OPTIONS.find((b) => b.id === o.bg);
  return {
    color: color && (!allowed || allowed[color.requires]) ? color.id : DEFAULT_LUNA_STYLE.color,
    bg: bg && (!allowed || allowed[bg.requires]) ? bg.id : DEFAULT_LUNA_STYLE.bg,
    home: typeof o.home === 'boolean' ? o.home : DEFAULT_LUNA_STYLE.home,
  };
}
