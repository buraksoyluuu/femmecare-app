import { ALL_ITEMS } from './catalog';

/** OB8'de seçilen belirtilerin günlük kayıttaki karşılıkları ("Sık kullandıkların"). */
const OB8_TO_ITEM: Record<string, string> = {
  mood: 'mood.anxious',
  swelling: 'preg.swelling',
};

export function favoriteItemIds(ob8: string[]): string[] {
  const ids = ob8.map((s) => OB8_TO_ITEM[s] ?? s).filter((id) => ALL_ITEMS[id]);
  return [...new Set(ids)];
}
