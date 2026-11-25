import { decrypt, encrypt } from '@/lib/secureStorage';
import { setSeverity } from '@/features/log/catalog';

import { isNetworkError, useOutbox } from '../outbox';

jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-crypto', () => ({}));

const mockPushLog = jest.fn();
let mockUid: string | null = 'u1';
jest.mock('@/features/cycle/api', () => ({
  pushLog: (...a: unknown[]) => mockPushLog(...a),
  currentUserId: async () => mockUid,
  qk: { log: (d: string) => ['log', d] },
}));
jest.mock('@react-native-community/netinfo', () => ({ addEventListener: () => () => {} }));

// eslint-disable-next-line import/first
import { flushOutbox } from '../OutboxSync';

const input = (date: string) => ({ date, flow: null, entries: { cramp: 2 }, note: null, bbt: null, weight: null, water: null });

beforeEach(() => {
  useOutbox.getState().clear();
  mockPushLog.mockReset();
  mockUid = 'u1';
});

describe('şifreli oturum', () => {
  it('AES-CTR gidiş-dönüş, anahtar yanlışsa açılmaz', () => {
    const key = new Uint8Array(32).map((_, i) => i);
    const enc = encrypt('{"access_token":"çok gizli"}', key);
    expect(enc).not.toContain('gizli');
    expect(decrypt(enc, key)).toBe('{"access_token":"çok gizli"}');
    expect(decrypt(enc, new Uint8Array(32))).not.toBe('{"access_token":"çok gizli"}');
  });
});

describe('K2 şiddet', () => {
  it('ayarlar, sınırlar, 0 kaldırır', () => {
    expect(setSeverity({}, 'cramp', 2)).toEqual({ cramp: 2 });
    expect(setSeverity({ cramp: 2 }, 'cramp', 9)).toEqual({ cramp: 3 });
    expect(setSeverity({ cramp: 2 }, 'cramp', 0)).toEqual({});
  });
});

describe('T14 çevrimdışı kuyruk', () => {
  it('ağ hatasını ayırt eder', () => {
    expect(isNetworkError(new TypeError('Network request failed'))).toBe(true);
    expect(isNetworkError({ message: 'violates check constraint' })).toBe(false);
  });

  it('aynı gün tek kayıt; gönderilince düşer', async () => {
    useOutbox.getState().enqueue(input('2026-11-20'), 'u1');
    useOutbox.getState().enqueue({ ...input('2026-11-20'), note: 'son' }, 'u1');
    useOutbox.getState().enqueue(input('2026-11-21'), 'u1');
    expect(Object.keys(useOutbox.getState().logs)).toHaveLength(2);
    const r = await flushOutbox();
    expect(r.sent.sort()).toEqual(['2026-11-20', '2026-11-21']);
    expect(mockPushLog.mock.calls.some(([x]) => x.note === 'son')).toBe(true);
    expect(useOutbox.getState().logs).toEqual({});
  });

  it('hâlâ çevrimdışıysa kuyrukta kalır; sunucu reddederse düşer', async () => {
    useOutbox.getState().enqueue(input('2026-11-20'), 'u1');
    mockPushLog.mockRejectedValueOnce(new TypeError('Network request failed'));
    await flushOutbox();
    expect(Object.keys(useOutbox.getState().logs)).toEqual(['2026-11-20']);
    mockPushLog.mockRejectedValueOnce({ message: 'invalid input' });
    const r = await flushOutbox();
    expect(r.failed).toEqual(['2026-11-20']);
    expect(useOutbox.getState().logs).toEqual({});
  });

  it('başka kullanıcıya ait kayıt yazılmaz', async () => {
    useOutbox.getState().enqueue(input('2026-11-20'), 'u1');
    mockUid = 'u2';
    await flushOutbox();
    expect(mockPushLog).not.toHaveBeenCalled();
    expect(useOutbox.getState().logs).toEqual({});
  });
});
