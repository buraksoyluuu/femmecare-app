import { profileDiffers } from '../merge';

test('mevcut hesap profili farklıysa sorulur', () => {
  expect(profileDiffers({ display_name: 'Burak', mode: 'perimenopause' }, { displayName: 'Barbie', mode: 'cycle' })).toBe(true);
  expect(profileDiffers({ display_name: 'Burak', mode: 'cycle' }, { displayName: null, mode: 'cycle' })).toBe(false);
  expect(profileDiffers({ display_name: 'Ayşe', mode: 'cycle' }, { displayName: 'Ayşe', mode: 'cycle' })).toBe(false);
});
