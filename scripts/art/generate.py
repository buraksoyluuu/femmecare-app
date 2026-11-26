"""Gebelik haftası meyve/sebze illüstrasyonlarını OpenAI görsel modeliyle üretir (CI'da).

Çıktı: apps/mobile/assets/fruits/<key>.png (512 px, şeffaf) ve apps/mobile/src/features/tools/fruitArt.ts
Ortam: OPENAI_API_KEY, ONLY (virgüllü anahtar listesi, isteğe bağlı), QUALITY (low|medium|high).
"""
import base64
import io
import json
import os
import sys
import urllib.error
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


MODELS = [m for m in (os.environ.get('MODEL') or 'gpt-image-1,gpt-image-1-mini,dall-e-3').split(',') if m]


def call(model: str, subject: str) -> bytes:
    payload = {'model': model, 'prompt': cfg['style'].format(subject=subject), 'size': '1024x1024', 'n': 1}
    if model.startswith('gpt-image'):
        payload.update({'background': 'transparent', 'quality': quality, 'output_format': 'png'})
    else:
        payload['prompt'] = payload['prompt'].replace('isolated on a fully transparent background', 'isolated on a plain pure white background')
        payload.update({'response_format': 'b64_json', 'quality': 'standard'})
    req = urllib.request.Request('https://api.openai.com/v1/images/generations', data=json.dumps(payload).encode(),
                                 headers={'Authorization': f'Bearer {key}', 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=300) as r:
        return base64.b64decode(json.load(r)['data'][0]['b64_json'])


def white_to_alpha(img: Image.Image) -> Image.Image:
    # dall-e-3 şeffaf arka plan vermez: kenardan erişilen beyazı şeffaf yap.
    from PIL import ImageDraw
    img = img.convert('RGBA')
    for xy in ((0, 0), (img.width - 1, 0), (0, img.height - 1), (img.width - 1, img.height - 1)):
        ImageDraw.floodfill(img, xy, (255, 255, 255, 0), thresh=40)
    return img


def gen(subject: str) -> Image.Image:
    last = None
    for m in MODELS:
        try:
            data = call(m, subject)
            img = Image.open(io.BytesIO(data)).convert('RGBA')
            return img if m.startswith('gpt-image') else white_to_alpha(img)
        except urllib.error.HTTPError as e:
            last = f'{m}: {e.code} {e.read().decode(errors="ignore")[:300]}'
            print(last, file=sys.stderr)
    raise SystemExit(last)


for k, subject in cfg['items'].items():
    dst = os.path.join(OUT, f'{k}.png')
    if only and k not in only:
        continue
    img = gen(subject)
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
