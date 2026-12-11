"""Maestro hierarchy JSON → okunur metin + sınırlar (hata ayıklama)."""
import json
import sys


def walk(n, out):
    a = n.get('attributes', {})
    t = a.get('accessibilityText') or a.get('text') or ''
    if t:
        out.append(f"{t[:50]} @{a.get('bounds', '')}")
    for c in n.get('children', []):
        walk(c, out)


try:
    d = json.load(open(sys.argv[1]))
    o = []
    walk(d, o)
    print('\n'.join(o[:120]))
except Exception as e:  # noqa: BLE001
    print('hierarchy okunamadı:', e)
