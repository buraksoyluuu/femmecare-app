
describe('PM5 hotFlashStats', () => {
  const { hotFlashStats } = jest.requireActual('@/features/tools/peri') as typeof import('@/features/tools/peri');
  const today = new Date(2026, 10, 26, 18);
  const at = (d: number, h: number) => new Date(2026, 10, d, h).toISOString();
  const ev = (d: number, h: number, tag: string | null = null) => ({ kind: 'hot_flash', at: at(d, h), intensity: 2, trigger_tag: tag });
  it('dönem, değişim, saat dilimi ve tetikleyici yüzdeleri', () => {
    const events = [ev(26, 14, 'coffee'), ev(25, 13, 'coffee,stress'), ev(20, 8), ev(5, 15), ev(4, 23)];
    const s = hotFlashStats(events, 14, today);
    expect(s.total).toBe(3);
    expect(s.daily).toHaveLength(14);
    expect(s.daily[13].count).toBe(1);
    expect(s.change).toBe(50); // önceki 14 günde 2
    expect(s.parts.find((p) => p.id === 'noon')!.pct).toBe(67);
    expect(s.triggers[0]).toEqual({ tag: 'coffee', pct: 67 });
  });
});
