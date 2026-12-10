jest.mock('expo-constants', () => ({ expoConfig: { extra: {} } }));
jest.mock('../supabase', () => ({ supabase: {} }));
import { queryParam } from '../socialAuth';

test('Google dönüş adresinden code/state okunur', () => {
  const u = 'com.googleusercontent.apps.123-abc:/oauth2redirect?state=s%201&code=4%2F0Ab&scope=email+openid';
  expect(queryParam(u, 'code')).toBe('4/0Ab');
  expect(queryParam(u, 'state')).toBe('s 1');
  expect(queryParam(u, 'scope')).toBe('email openid');
  expect(queryParam(u, 'yok')).toBeNull();
});
