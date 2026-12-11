import { cardPlacement, onScreen } from '../store';

test('ekran dışı hedefte kart alta (spot yok); ekrandaki hedefte üst/alt', () => {
  const H = 850;
  expect(onScreen({ x: 0, y: 1400, w: 300, h: 200 }, H)).toBe(false);
  expect(cardPlacement({ x: 0, y: 1400, w: 300, h: 200 }, H)).toBe('bottom');
  expect(cardPlacement({ x: 0, y: 100, w: 300, h: 60 }, H)).toBe('below');
  expect(cardPlacement({ x: 0, y: 600, w: 300, h: 120 }, H)).toBe('above');
});
