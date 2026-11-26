# İnsan sesi klipler (Chatterbox Multilingual, MIT lisansı)

Yerel/CPU üretim. OpenAI TTS yerine kullanılır (daha doğal tonlama).

1. `python -m venv cbx && cbx/bin/pip install chatterbox-tts faster-whisper "setuptools<81"`
2. `cbx/bin/python build.py <tr|en> <çıktı> [anahtar1,anahtar2]` — her klip Whisper ile dinlenip doğrulanır, uymazsa yeniden üretilir.
3. `cbx/bin/python count2.py <tr|en> <çıktı>` — 3-2-1 sayılar tek cümleden üretilip kelime zamanlarıyla bölünür (doğal tonlama).
4. `python finalize.py` — sessizlik kırpma, yumuşak giriş/çıkış, seviye (komutlar -3 dBFS, sayılar -6.5 dBFS).

Betiklerdeki `/tmp/cbt`, `/tmp/vs` yolları çalışma klasörleridir; kendi ortamına göre değiştir.
