import { PERI_ICON } from '@/features/tools/peri';
import { QUICK_ITEMS } from '@/features/today/model';
import { ALL_ITEMS } from '../catalog';

/** Madde 18: aynı semptom her ekranda aynı ikon (kayıt, hızlı kayıt, geçmiş/analiz). */
test('semptom ikonları tek setten', () => {
  expect(ALL_ITEMS.hotFlash.emoji).toBe(PERI_ICON.hot_flash);
  expect(ALL_ITEMS.nightSweats.emoji).toBe(PERI_ICON.night_sweat);
  expect(ALL_ITEMS.sleep.emoji).toBe(PERI_ICON.sleep_check);
  for (const items of Object.values(QUICK_ITEMS)) for (const q of items) if (ALL_ITEMS[q.id] && !q.label) expect(q.emoji).toBe(ALL_ITEMS[q.id].emoji);
});
