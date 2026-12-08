import { useProfile } from '@/features/cycle/api';
import { useEntitlements } from '@/features/platform/api';

import { parseAvatar, useBadges, WARDROBE, wardrobeAllowed } from './api';
import { parseLunaStyle, type LunaStyle } from './lunaStyle';

/** Kullanıcının Luna'sı: açık aksesuarlar + renk/arka plan + "ana ekranda göster". */
export function useMyLuna(): LunaStyle & { items: string[] } {
  const profile = useProfile();
  const ent = useEntitlements();
  const badges = useBadges();
  const allowed = wardrobeAllowed((badges.data ?? []).map((b) => b.badge), ent.data);
  const style = parseLunaStyle(profile.data?.luna_style, badges.isSuccess ? allowed : undefined);
  const items = parseAvatar(profile.data?.avatar).items.filter((id) => {
    const w = WARDROBE.find((x) => x.id === id);
    return !!w && (!badges.isSuccess || allowed[w.requires]);
  });
  return { ...style, items };
}
