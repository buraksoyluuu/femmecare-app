import { readdirSync, statSync } from 'fs';
import { join } from 'path';

const root = join(__dirname, '../app');
function walk(d: string): string[] {
  return readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : f.endsWith('.tsx') ? [join(d, f)] : []));
}

// Kök _layout bildirim modülünü modül seviyesinde yapılandırır (jest mock'u desteklemiyor).
const SKIP = ['/_layout.tsx'];

/** Expo Router tüm rotaları açılışta yükler: modül seviyesinde atılan bir hata uygulamayı açılışta düşürür. */
describe('route modules load', () => {
  for (const f of walk(root).filter((x) => !SKIP.includes(x.replace(root, '')))) {
    it(f.replace(root, ''), () => {
      jest.isolateModules(() => {
        const m = require(f);
        expect(typeof m.default).toBe('function');
      });
    });
  }
});
