"""Kaynaktaki sabit t('…') anahtarlarının TR/EN'de bulunduğunu ve iki dilin aynı anahtarlara sahip olduğunu denetler."""
import json, re, pathlib, sys

def flat(d, p=''):
    out = {}
    for k, v in d.items():
        key = f'{p}.{k}' if p else k
        if isinstance(v, dict):
            out.update(flat(v, key))
        else:
            out[key] = v
    return out

tr = flat(json.load(open('src/i18n/locales/tr.json')))
en = flat(json.load(open('src/i18n/locales/en.json')))
used = set()
for f in pathlib.Path('src').rglob('*.ts*'):
    if '__tests__' in str(f):
        continue
    for m in re.finditer(r"""\bt\(\s*['"]([a-zA-Z0-9_.]+)['"]""", f.read_text()):
        used.add(m.group(1))

def has(d, k):
    # i18next çoğul ekleri ve nesne döndüren anahtarlar
    return k in d or any(x.startswith(k + '.') or x.startswith(k + '_') for x in d)

missing = sorted(k for k in used if not has(tr, k))
diff = sorted(set(tr) ^ set(en))
for k in missing:
    print('MISSING', k)
for k in diff:
    print('TR/EN DIFF', k)
sys.exit(1 if missing or diff else 0)
