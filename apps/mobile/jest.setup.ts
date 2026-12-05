// Ortak test kurulumu
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Testlerde gerçek Supabase'e bağlanılmaz; istemci yalnızca oluşturulabilsin diye.
process.env.EXPO_PUBLIC_SUPABASE_URL ??= 'https://test.supabase.co';
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??= 'test-anon-key';

// expo-audio yerel modülü testte yok: sesli koç sessiz çalışır.
jest.mock('expo-audio', () => ({
  createAudioPlayer: () => ({ play: jest.fn(), pause: jest.fn(), seekTo: jest.fn(() => Promise.resolve()), remove: jest.fn() }),
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
}));

// expo-widgets / @expo/ui yerel modülleri testte yok.
jest.mock('expo-widgets', () => ({ widgetsDirectory: null, createWidget: () => ({ getTimeline: () => Promise.resolve([]), updateSnapshot: jest.fn() }), addUserInteractionListener: () => ({ remove: jest.fn() }) }));

// AdMob yerel modülü testte yok.
jest.mock('react-native-google-mobile-ads', () => ({
  __esModule: true,
  default: () => ({ initialize: jest.fn(async () => []), setRequestConfiguration: jest.fn(async () => undefined) }),
  AdsConsent: { gatherConsent: jest.fn(async () => ({ canRequestAds: false })), showPrivacyOptionsForm: jest.fn(async () => undefined) },
  MaxAdContentRating: { PG: 'PG' },
  TestIds: { ADAPTIVE_BANNER: 'test-banner', REWARDED: 'test-rewarded' },
  BannerAd: () => null,
  BannerAdSize: { INLINE_ADAPTIVE_BANNER: 'INLINE_ADAPTIVE_BANNER' },
  RewardedAd: { createForAdRequest: jest.fn() },
  RewardedAdEventType: { LOADED: 'loaded', EARNED_REWARD: 'earned' },
  AdEventType: { CLOSED: 'closed', ERROR: 'error' },
}));
