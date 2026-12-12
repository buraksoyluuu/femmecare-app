import { act, render } from '@testing-library/react-native';
import { AppState, Platform } from 'react-native';

import '@/i18n';

import { AppLock } from '../AppLock';
import { useAppLock } from '../lockStore';

jest.mock('@/components/fc/Luna', () => ({ Luna: () => null }));
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(async () => '1'), setItem: jest.fn(async () => undefined) }));
const mockAuth = jest.fn(async () => ({ success: true }));
const auth = mockAuth;
jest.mock('expo-local-authentication', () => ({ authenticateAsync: (...a: unknown[]) => mockAuth(...(a as [])) }));

/** Build 25: Face ID başarılı olunca "active" olayı eski arka plan zamanıyla tekrar kilitliyordu → sonsuz döngü. */
describe('uygulama kilidi', () => {
  let emit: (s: string) => void = () => undefined;
  beforeAll(() => {
    Object.defineProperty(Platform, 'OS', { get: () => 'ios' });
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_e, cb) => {
      emit = cb as (s: string) => void;
      return { remove: () => undefined } as never;
    });
  });

  const flush = async () => {
    for (let i = 0; i < 10; i++) await Promise.resolve();
  };

  it('doğrulamadan sonra gelen inactive/active geçişleri yeniden kilitlemez', async () => {
    let now = Date.parse('2026-12-12T12:00:00Z');
    const spy = jest.spyOn(Date, 'now').mockImplementation(() => now);
    render(<AppLock />);
    await act(flush);
    await act(flush);
    expect(useAppLock.getState().locked).toBe(false);
    const calls = auth.mock.calls.length;

    // 40 sn arka planda kal, dön → bir kez kilitlenir ve doğrulanır
    now += 5_000;
    act(() => emit('background'));
    now += 40_000;
    await act(async () => {
      emit('active');
      await flush();
    });
    expect(auth.mock.calls.length).toBe(calls + 1);
    expect(useAppLock.getState().locked).toBe(false);

    // Face ID penceresinin ürettiği inactive → active (2 sn sonra da) tekrar kilitlemez
    now += 3_000;
    await act(async () => {
      emit('inactive');
      emit('active');
      await flush();
    });
    expect(useAppLock.getState().locked).toBe(false);
    expect(auth.mock.calls.length).toBe(calls + 1);
    spy.mockRestore();
  });
});
