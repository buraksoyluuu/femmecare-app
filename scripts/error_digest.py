"""error_groups çıktısını Markdown özete çevirir; hata yoksa boş çıktı. Kullanım: python3 -I scripts/error_digest.py groups.json"""
import json
import sys

groups = json.load(open(sys.argv[1]))
if not groups:
    sys.exit(0)
total = sum(g['n'] for g in groups)
fatal = sum(g['fatal'] for g in groups)
print(f"### Son 24 saat: {total} hata · {len(groups)} farklı · {fatal} ölümcül\n")
print('| Adet | Kişi | Ölümcül | Ekran | Sürüm | Hata |')
print('|---:|---:|---:|---|---|---|')
for g in groups[:25]:
    msg = (g['sample'] or '').replace('|', '\\|').replace('\n', ' ')[:180]
    ver = ', '.join(v for v in (g.get('versions') or []) if v)
    print(f"| {g['n']} | {g['users']} | {g['fatal']} | {g.get('screen') or '—'} | {ver} | `{msg}` |")
print('\nAyrıntı: panel › Hatalar. Yerel çökmeler: Firebase › Crashlytics.')
