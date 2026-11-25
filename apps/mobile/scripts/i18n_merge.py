"""i18n anahtarlarını TR/EN dosyalarına derin birleştirir: python3 scripts/i18n_merge.py patch.json"""
import json, sys

def merge(a, b):
    for k, v in b.items():
        if isinstance(v, dict) and isinstance(a.get(k), dict):
            merge(a[k], v)
        else:
            a[k] = v

patch = json.load(open(sys.argv[1]))
for lang in ('tr', 'en'):
    p = f'src/i18n/locales/{lang}.json'
    d = json.load(open(p))
    merge(d, patch[lang])
    with open(p, 'w') as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write('\n')
