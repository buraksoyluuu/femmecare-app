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
        open(raw, 'wb').write(tts(text, cfg['instructions'][lang]))
        # Baştaki/sondaki sessizliği kırp, sesi normalize et → zamanlama sayaçla örtüşsün.
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-af',
                        'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.1,areverse,loudnorm=I=-16:TP=-1.5',
                        '-ac', '1', '-ar', '44100', '-b:a', '64k', dst], check=True)
        os.remove(raw)
        lines.append(f"    {k}: require('../../../assets/audio/{lang}/{k}.mp3'),")
        print(lang, k, os.path.getsize(dst), file=sys.stderr)
    lines.append('  },')
lines.append('} as const;')
lines.append('')
lines.append('export type ClipKey = keyof (typeof CLIPS)["tr"];')
os.makedirs(os.path.dirname(CLIPS), exist_ok=True)
open(CLIPS, 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
