"""Üretilmiş egzersiz kliplerini yumuşatır (generate.py sonrası da çalıştırılabilir, idempotent değil: orijinalden çalıştır).

- Hafif yavaşlatma (perde korunur) → aceleci/kesik his azalır
- Yumuşak giriş/çıkış (fade) → klipler "tık" diye başlayıp bitmez
- Tizleri hafif kırp, küçük oda yankısı → daha sıcak, insan sesi
- Sayılar diğer komutlardan biraz daha kısık
Kullanım: python3 scripts/voice/soften.py <kaynak_klasör> <hedef_klasör>
"""
import os
import subprocess
import sys

src, dst = sys.argv[1], sys.argv[2]
for lang in sorted(os.listdir(src)):
    os.makedirs(os.path.join(dst, lang), exist_ok=True)
    for f in sorted(os.listdir(os.path.join(src, lang))):
        if not f.endswith('.mp3'):
            continue
        key = f[:-4]
        number = key.startswith('n') and key[1:].isdigit()
        tempo = 0.9 if not key in ('start', 'done', 'nextSet') else 0.94
        inp, out = os.path.join(src, lang, f), os.path.join(dst, lang, f)
        dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', inp], capture_output=True, text=True).stdout)
        tail = 0.18  # yankının sönmesi için sona eklenen sessizlik
        total = dur / tempo + tail
        af = ','.join([
            'adelay=20|20',
            f'atempo={tempo}',
            'highpass=f=80',
            'equalizer=f=250:t=q:w=1:g=1.5',      # gövde/sıcaklık
            'highshelf=f=6500:g=-3.5',            # sert "s" ve tizler
            'acompressor=threshold=-20dB:ratio=2:attack=15:release=200:makeup=1',
            'aecho=0.85:0.55:35|60:0.12|0.07',     # çok hafif oda
            f'apad=pad_dur={tail}',
            f'atrim=0:{total:.3f}',
            'afade=t=in:st=0:d=0.06',
            f'afade=t=out:st={max(0, total - 0.22):.3f}:d=0.22',
        ])
        tmp = out + '.wav'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', inp, '-af', af, '-ac', '1', '-ar', '44100', tmp], check=True)
        # Tepe seviyesini hedefe çek: komutlar -3 dBFS, sayılar -6.5 dBFS (daha yumuşak)
        det = subprocess.run(['ffmpeg', '-hide_banner', '-i', tmp, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
        peak = float(det.split('max_volume:')[1].split('dB')[0])
        target = -6.5 if number else -3.0
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', f'volume={target - peak:.2f}dB', '-b:a', '96k', out], check=True)
        os.remove(tmp)
        print(lang, key, round(total, 2))
