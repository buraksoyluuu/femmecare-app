"""Gebelik haftası meyve/sebze illüstrasyonlarını OpenAI görsel modeliyle üretir (CI'da).

Çıktı: apps/mobile/assets/fruits/<key>.png (512 px, şeffaf) ve apps/mobile/src/features/tools/fruitArt.ts
Ortam: OPENAI_API_KEY, ONLY (virgüllü anahtar listesi, isteğe bağlı), QUALITY (low|medium|high).
"""
import base64
import io
import json
import os
import urllib.request

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'apps/mobile/assets/fruits')
MAP = os.path.join(ROOT, 'apps/mobile/src/features/tools/fruitArt.ts')
cfg = json.load(open(os.path.join(ROOT, 'scripts/art/fruits.json'), encoding='utf-8'))
key = os.environ['OPENAI_API_KEY']
only = {x.strip() for x in (os.environ.get('ONLY') or '').split(',') if x.strip()}
quality = os.environ.get('QUALITY') or 'medium'
os.makedirs(OUT, exist_ok=True)


def gen(subject: str) -> bytes:
    body = json.dumps({
        'model': 'gpt-image-1', 'prompt': cfg['style'].format(subject=subject), 'size': '1024x1024',
        'background': 'transparent', 'quality': quality, 'output_format': 'png', 'n': 1,
    }).encode()
    req = urllib.request.Request('https://api.openai.com/v1/images/generations', data=body,
                                 headers={'Authorization': f'Bearer {key}', 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=300) as r:
        return base64.b64decode(json.load(r)['data'][0]['b64_json'])


for k, subject in cfg['items'].items():
    dst = os.path.join(OUT, f'{k}.png')
    if only and k not in only:
        continue
    img = Image.open(io.BytesIO(gen(subject))).convert('RGBA')
    bbox = img.getbbox()
    if bbox:
        img = img.crop(bbox)
    # Kare tuvale ortala, %8 kenar boşluğu
    side = int(max(img.size) * 1.16)
    canvas = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    canvas.paste(img, ((side - img.width) // 2, (side - img.height) // 2), img)
    canvas.resize((512, 512), Image.LANCZOS).save(dst, optimize=True)
    print(k, os.path.getsize(dst))

lines = ['// Otomatik üretildi: scripts/art/generate.py — elle düzenleme.', '/** Haftalık meyve/sebze illüstrasyonları (FR1–FR6). Emoji yalnızca yedek. */', 'export const FRUIT_ART: Record<string, number> = {']
for k in cfg['items']:
    if not os.path.exists(os.path.join(OUT, f'{k}.png')):
        continue
    lines.append(f"  {k}: require('../../../assets/fruits/{k}.png'),")
lines.append('};')
open(MAP, 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
