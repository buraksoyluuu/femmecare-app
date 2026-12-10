import { groupEntries, hotFlashStats, isQuickDuplicate, periLevel, periToday } from '../peri';

const today = new Date(2026, 11, 11, 15, 0, 0);
const at = (h: number, m: number, s = 0) => new Date(2026, 11, 11, h, m, s).toISOString();
const ev = (kind: string, a: string, i = 2) => ({ id: a + kind, kind, at: a, intensity: i, trigger_tag: null });

describe('madde 3: perimenopoz sayaçları tek kaynaktan', () => {
  // Videodaki senaryo: 1 dakikada 7 kayıt (karışık tür).
  const seven = [
    ev('night_sweat', at(2, 18, 1)), ev('night_sweat', at(2, 18, 9)), ev('hot_flash', at(2, 18, 20)),
    ev('hot_flash', at(2, 18, 30)), ev('night_sweat', at(2, 18, 40)), ev('hot_flash', at(2, 18, 50)), ev('night_sweat', at(2, 19, 0)),
  ];
  it('ana kart 7 kayıt görür ve "yoğun" der', () => {
    const s = periToday(seven, today);
    expect(s.todayCount).toBe(7);
    expect(s.todayHot + s.todaySweat).toBe(7);
    expect(s.level).toBe('intense');
  });
  it('analiz toplamı 7 (tür kırılımıyla), günlük sayı bugünde 7', () => {
    const a = hotFlashStats(seven, 14, today);
    expect(a.total).toBe(7);
    expect(a.hotTotal).toBe(3);
    expect(a.sweatTotal).toBe(4);
    expect(a.daily[a.daily.length - 1].count).toBe(7);
  });
  it('düzeyler: 0 sakin, 1–3 hafif, 4+ yoğun', () => {
    expect([0, 1, 3, 4].map(periLevel)).toEqual(['calm', 'light', 'light', 'intense']);
  });
});

describe('madde 4: tek dokunuş koruması', () => {
  it('aynı tür 60 sn içinde tekrar → onay', () => {
    const list = [ev('hot_flash', at(14, 59, 30))];
    expect(isQuickDuplicate(list, 'hot_flash', today)).toBe(true);
    expect(isQuickDuplicate(list, 'night_sweat', today)).toBe(false);
    expect(isQuickDuplicate([ev('hot_flash', at(14, 58, 0))], 'hot_flash', today)).toBe(false);
  });
  it('ardışık aynı kayıtlar ×N olarak gruplanır', () => {
    const g = groupEntries([ev('hot_flash', at(10, 0, 0)), ev('hot_flash', at(10, 0, 20)), ev('night_sweat', at(10, 0, 30)), ev('hot_flash', at(11, 0, 0))]);
    expect(g.map((x) => x.count)).toEqual([2, 1, 1]);
  });
});
