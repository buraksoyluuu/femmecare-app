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
