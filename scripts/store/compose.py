"""Simülatör ekran görüntülerini 1290x2796 mağaza görsellerine çevirir (başlık + alt başlık + çerçeveli ekran).
Kullanım: python3 scripts/store/compose.py <giriş_klasörü> <çıkış_klasörü>"""
import sys, pathlib
from PIL import Image, ImageDraw, ImageFont, ImageFilter

FONT = (sys.argv[3] if len(sys.argv) > 3 else 'apps/mobile/node_modules') + '/@expo-google-fonts/plus-jakarta-sans/{}/PlusJakartaSans_{}.ttf'
H1 = ImageFont.truetype(FONT.format('800ExtraBold', '800ExtraBold'), 96)
H2 = ImageFont.truetype(FONT.format('600SemiBold', '600SemiBold'), 50)
W, H = 1290, 2796
# (dosya önü, başlık, alt başlık) — mağaza sırası
SHOTS = [
    ('store-1-bugun', 'Döngünü tek bakışta gör', "Faz, tahmin ve Luna'nın günlük notu"),
    ('store-9-perimenopoz', 'Perimenopoz araçları', 'Sıcak basması, tetikleyici, 8 haftalık eğilim'),
    ('store-7-gebelik', 'Hafta hafta gebelik', 'Bebeğinin gelişimi ve sana özel öneriler'),
    ('store-2-takvim', 'Akıllı döngü takvimi', 'Düzensiz döngü ve PKOS için tahmin aralığı'),
    ('store-3-luna', "Luna'ya sor", 'Güvenlik kurallı sağlık asistanın'),
    ('store-4-icerik', 'Jinekolog onaylı içerik', 'Her makalede onaylayan hekim ve tarih'),
    ('store-5-topluluk', 'Güvenli topluluk', 'Kişisel bilgi kalkanı ve moderasyon'),
    ('store-8-hafta', 'Haftaya uygun yapılacaklar', 'Tekme sayacı ve 5-1-1 kasılma zamanlayıcı'),
    ('store-6-dolap', "Luna'yı giydir", 'Kayıt yaptıkça yeni parçalar açılır'),
]


def bg():
    g = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(g)
    top, bot = (200, 69, 95), (120, 40, 224)
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=tuple(int(top[i] + (bot[i] - top[i]) * t) for i in range(3)))
    return g


def rounded(im, r):
    m = Image.new('L', im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, im.size[0] - 1, im.size[1] - 1], r, fill=255)
    out = Image.new('RGBA', im.size); out.paste(im, (0, 0), m)
    return out


src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); dst.mkdir(parents=True, exist_ok=True)
n = 0
for key, title, sub in SHOTS:
    f = next(iter(sorted(src.rglob(f'{key}*.png'))), None)
    if not f:
        print('yok:', key); continue
    n += 1
    shot = Image.open(f).convert('RGB')
    sw = 1050; sh = int(shot.height * sw / shot.width)
    shot = rounded(shot.resize((sw, sh), Image.LANCZOS), 64)
    canvas = bg().convert('RGBA')
    d = ImageDraw.Draw(canvas)
    for text, font, y, fill in ((title, H1, 170, 'white'), (sub, H2, 300, (255, 236, 242))):
        w = d.textlength(text, font=font); d.text(((W - w) / 2, y), text, font=font, fill=fill)
    x, y = (W - sw) // 2, 440
    shadow = Image.new('RGBA', canvas.size, 0)
    ImageDraw.Draw(shadow).rounded_rectangle([x, y + 24, x + sw, y + 24 + sh], 64, fill=(40, 0, 60, 110))
    canvas = Image.alpha_composite(canvas, shadow.filter(ImageFilter.GaussianBlur(30)))
    canvas.alpha_composite(shot, (x, y))
    canvas.convert('RGB').save(dst / f'iphone69_{n}.jpg', quality=90)
    print('✓', n, key, f.name)
