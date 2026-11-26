"""Tüm klipleri Chatterbox ile üretir; her klibi Whisper ile dinleyip doğrular, uymazsa yeniden üretir.
Kullanım: python build.py <lang> <out_dir>"""
import json
import os
import re
import sys
import time
import unicodedata

import torch
import torchaudio as ta
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

sys.path.insert(0, '/tmp/cbt')
from asr import text_of  # noqa: E402

lang, out = sys.argv[1], sys.argv[2]
only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
cfg = json.load(open('/home/claude/femmecare-app/scripts/voice/phrases.json', encoding='utf-8'))
phrases = cfg['phrases'][lang]
# Tek kelimelik kısa komutlar için doğal varyantlar (model çok kısa metinde zorlanıyor)
VARIANTS = {
    'tr': {'exhale': ['Nefes ver.', 'Ve nefes ver.', 'Nefesini ver.'], 'n1': ['Bir.', 'bir', 'Bir...'],
           'hold': ['Tut.', 'Nefesini tut.'], 'rest': ['Dinlen.', 'Biraz dinlen.'],
           'squeeze': ['Kaslarını sık.', 'Şimdi sık.'], 'release': ['Bırak.', 'Ve bırak.', 'Gevşe.'], 'n2': ['İki.', 'iki'], 'n4': ['Dört.', 'dört'], 'nextSet': ['Sıradaki set.', 'Sıradaki sete geçelim.'], 'n5': ['Beş.', 'beş'], 'n10': ['On.', 'on']},
    'en': {'n1': ['One.', 'one', 'One...'], 'hold': ['Hold.', 'And hold.'], 'nextSet': ['On to the next set.', 'Next set, when you are ready.'], 'done': ['Great job, you are all done.', 'Beautiful. You are all done.']},
}
NUM = {'tr': {'n1': 'bir', 'n2': 'iki', 'n3': 'üç', 'n4': 'dört', 'n5': 'beş', 'n6': 'altı', 'n7': 'yedi', 'n8': 'sekiz', 'n9': 'dokuz', 'n10': 'on'},
       'en': {'n1': 'one', 'n2': 'two', 'n3': 'three', 'n4': 'four', 'n5': 'five', 'n6': 'six', 'n7': 'seven', 'n8': 'eight', 'n9': 'nine', 'n10': 'ten'}}
DIGITS = {'tr': {}, 'en': {}}


def norm(s):
    s = unicodedata.normalize('NFC', s).lower().replace('ı', 'i').replace('İ', 'i')
    return re.sub(r'[^a-zçğöşüi0-9 ]', '', s).split()


def ok(key, text, heard, dur, heard_target=''):
    words = norm(text)
    got = norm(heard)
    if key in NUM[lang]:
        good = got and (got[0] == norm(NUM[lang][key])[0] or got[0] == key[1:])
        return good and len(got) == 1 and dur <= 1.6
    if key in ('squeeze', 'release', 'exhale', 'hold', 'rest', 'nextSet', 'done'):
        words = norm(heard_target)
    import difflib
    hit = sum(1 for w in words if any(difflib.SequenceMatcher(None, w, g).ratio() >= 0.75 for g in got))
    need = len(words) if len(words) < 4 else len(words) - 1
    return hit >= need and len(got) <= len(words) and dur <= 0.5 * len(text.split()) + 1.9


torch.set_num_threads(2)
m = ChatterboxMultilingualTTS.from_pretrained(device='cpu')
os.makedirs(out, exist_ok=True)
report = {}
for k, text in phrases.items():
    if only and k not in only:
        continue
    variants = VARIANTS.get(lang, {}).get(k, [text])
    done = False
    for attempt in range(8):
        v = variants[attempt % len(variants)]
        torch.manual_seed(1000 + attempt * 17)
        try:
            wav = m.generate(v, language_id=lang, exaggeration=0.3, cfg_weight=0.35, temperature=0.6 + 0.05 * (attempt % 3))
        except Exception as e:  # model iç hatası: yeniden dene
            print(k, attempt, 'error', e, flush=True)
            continue
        path = os.path.join(out, f'{k}.wav')
        # konuşmadan sonra gelen uydurma devamı at: ilk >0.35 sn sessizlikte kes
        env = wav[0].abs().unfold(0, 480, 480).max(dim=1).values  # 20 ms pencereler
        on = (env > 0.03).nonzero()
        if len(on):
            first = on[0].item(); last = first; gap = 0
            for i in range(first, len(env)):
                if env[i] > 0.03:
                    last = i; gap = 0
                else:
                    gap += 1
                    if gap * 0.02 > 0.35:
                        break
            wav = wav[:, : min(wav.shape[1], (last + 8) * 480)]
        ta.save(path, wav, m.sr)
        heard, dur = text_of(path, lang)
        # sondaki uzun sessizliği hesaba katma: kaba kırpma sonrası süre
        trimmed = wav[0].abs()
        idx = (trimmed > 0.02).nonzero()
        speech = (idx[-1].item() - idx[0].item()) / m.sr if len(idx) else 0
        good = ok(k, text, heard, speech, v)
        print(k, attempt, repr(v), round(speech, 2), '|', heard, '|', 'OK' if good else 'retry', flush=True)
        if good:
            report[k] = {'text': v, 'heard': heard, 'speech_sec': round(speech, 2), 'attempt': attempt}
            done = True
            break
    if not done:
        report[k] = {'text': text, 'failed': True}
json.dump(report, open(os.path.join(out, 'report.json'), 'w'), ensure_ascii=False, indent=1)
print('BITTI', sum(1 for r in report.values() if r.get('failed')), 'başarısız', flush=True)
