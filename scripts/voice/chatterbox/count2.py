"""Geri sayımı tek cümle üretir, Whisper kelime zamanlarıyla üçe böler (n3, n2, n1) ve her parçayı tekrar doğrular.
Kullanım: python count2.py <lang> <out_dir>"""
import os
import sys

import torch
import torchaudio as ta
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

sys.path.insert(0, '/tmp/cbt')
from asr import m as asr, text_of  # noqa: E402

lang, out = sys.argv[1], sys.argv[2]
TEXT = {'tr': ['Üç... iki... bir.', 'Üç, iki, bir.'], 'en': ['Three... two... one.', 'Three, two, one.']}[lang]
WANT = {'tr': [['üç', '3'], ['iki', '2'], ['bir', '1', 'biş']], 'en': [['three', '3'], ['two', '2'], ['one', '1']]}[lang]
torch.set_num_threads(2)
m = ChatterboxMultilingualTTS.from_pretrained(device='cpu')
os.makedirs(out, exist_ok=True)


def clean(s):
    return s.replace('İ', 'i').replace('I', 'ı').lower().strip(' .,!?…')


for attempt in range(12):
    torch.manual_seed(900 + attempt * 31)
    try:
        wav = m.generate(TEXT[attempt % 2], language_id=lang, exaggeration=0.3, cfg_weight=0.35, temperature=0.6)
    except Exception as e:
        print('error', e, flush=True)
        continue
    w = wav[0]
    w16 = ta.functional.resample(w, m.sr, 16000).numpy()
    segs, _ = asr.transcribe(w16, language=lang, word_timestamps=True, beam_size=5)
    words = [x for s in segs for x in (s.words or [])]
    got = [clean(x.word) for x in words]
    print(attempt, got, flush=True)
    if len(words) != 3 or any(g not in want for g, want in zip(got, WANT)):
        continue
    bounds = [0.0]
    for a, b in zip(words, words[1:]):
        bounds.append((a.end + b.start) / 2)
    bounds.append(min(len(w) / m.sr, words[-1].end + 0.25))
    ok = True
    for i, key in enumerate(['n3', 'n2', 'n1']):
        a, b = int(bounds[i] * m.sr), int(bounds[i + 1] * m.sr)
        p = os.path.join(out, f'{key}.wav')
        ta.save(p, w[a:b].unsqueeze(0), m.sr)
        heard, d = text_of(p, lang)
        print(' ', key, round(d, 2), repr(heard), flush=True)
        if clean(heard) not in WANT[i]:
            ok = False
    if ok:
        print('OK', attempt, flush=True)
        break
