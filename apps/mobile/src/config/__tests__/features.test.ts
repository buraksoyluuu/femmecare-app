describe('özellik anahtarları', () => {
  it('partner varsayılan kapalı, yalnız "1" ile açılır', () => {
    jest.isolateModules(() => {
      delete process.env.EXPO_PUBLIC_FEATURE_PARTNER;
      expect(require('../features').features.partner).toBe(false);
    });
    jest.isolateModules(() => {
      process.env.EXPO_PUBLIC_FEATURE_PARTNER = '1';
      expect(require('../features').features.partner).toBe(true);
      delete process.env.EXPO_PUBLIC_FEATURE_PARTNER;
    });
  });
});
