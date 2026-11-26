"""Egzersiz sesli rehberlik kliplerini OpenAI TTS ile üretir (CI'da çalışır).

Çıktı: apps/mobile/assets/audio/<lang>/<key>.mp3 ve apps/mobile/src/features/voice/clips.ts
Ortam: OPENAI_API_KEY, isteğe bağlı VOICE (varsayılan "shimmer"), MODEL (varsayılan "gpt-4o-mini-tts").
"""
import json
import os
import subprocess
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'apps/mobile/assets/audio')
CLIPS = os.path.join(ROOT, 'apps/mobile/src/features/voice/clips.ts')
cfg = json.load(open(os.path.join(ROOT, 'scripts/voice/phrases.json'), encoding='utf-8'))
key = os.environ['OPENAI_API_KEY']
voice = os.environ.get('VOICE') or 'shimmer'
model = os.environ.get('MODEL') or 'gpt-4o-mini-tts'


def duration(path: str):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True)
    try:
        return float(r.stdout.strip())
    except ValueError:
        return None


def tts(text: str, instructions: str) -> bytes:
    body = json.dumps({'model': model, 'voice': voice, 'input': text, 'instructions': instructions, 'response_format': 'mp3'}).encode()
    req = urllib.request.Request('https://api.openai.com/v1/audio/speech', data=body, headers={'Authorization': f'Bearer {key}', 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


lines = ['// Otomatik üretildi: scripts/voice/generate.py — elle düzenleme.', 'export const CLIPS = {']
for lang, phrases in cfg['phrases'].items():
    os.makedirs(os.path.join(OUT, lang), exist_ok=True)
    lines.append(f'  {lang}: {{')
    for k, text in phrases.items():
        raw = os.path.join(OUT, lang, f'{k}.raw.mp3')
        dst = os.path.join(OUT, lang, f'{k}.mp3')
        ok = False
        for attempt in range(3):
            open(raw, 'wb').write(tts(text, cfg['instructions'][lang]))
            # Baştaki/sondaki sessizliği kırp, sesi normalize et → zamanlama sayaçla örtüşsün.
            trim = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.15,areverse,'
            for af in (trim + 'loudnorm=I=-16:TP=-1.5', 'loudnorm=I=-16:TP=-1.5'):
                subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-af', af, '-ac', '1', '-ar', '44100', '-b:a', '64k', dst], check=True)
                d = duration(dst)
                if d is not None and 0.25 <= d <= max(1.6, len(text) * 0.1):
                    ok = True
                    break
            if ok:
                break
        if not ok:
            sys.exit(f'{lang}/{k}: geçerli ses üretilemedi')
        os.remove(raw)
        lines.append(f"    {k}: require('../../../assets/audio/{lang}/{k}.mp3'),")
        print(lang, k, round(duration(dst) or 0, 2), file=sys.stderr)
    lines.append('  },')
lines.append('} as const;')
lines.append('')
lines.append('export type ClipKey = keyof (typeof CLIPS)["tr"];')
os.makedirs(os.path.dirname(CLIPS), exist_ok=True)
open(CLIPS, 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
