import glob
import sys

import torchaudio as ta
from faster_whisper import WhisperModel

m = WhisperModel('small', device='cpu', compute_type='int8')


def text_of(path, lang):
    w, sr = ta.load(path)
    w = ta.functional.resample(w.mean(0), sr, 16000).numpy()
    segs, _ = m.transcribe(w, language=lang, beam_size=5)
    return ' '.join(s.text.strip() for s in segs), len(w) / 16000


if __name__ == '__main__':
    for f in sorted(glob.glob(sys.argv[1] + '/*.wav')):
        t, d = text_of(f, sys.argv[2])
        print(f.split('/')[-1], round(d, 2), '|', t)
