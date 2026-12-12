"""Luna hazır sorularının yanıtlarını BİR KEZ üretip sunucu önbelleğine (luna_answer_cache) yazar.

Sonraki kullanıcılar bu soruları sorduğunda yanıt önbellekten anında döner; yapay zekâya istek gitmez.
Zaten önbellekte olanlar atlanır (tekrar çalıştırmak ücretsizdir). Kullanım (CI):
  SERVICE_KEY=... PROJECT_REF=... python3 -I scripts/luna_prewarm.py apps/mobile/src/i18n/locales
"""
import json
import os
import sys
import urllib.request

LOC_DIR = sys.argv[1]
URL = f"https://{os.environ['PROJECT_REF']}.supabase.co/functions/v1/luna-chat"
KEY = os.environ['SERVICE_KEY']


def mode_of(q: str) -> str:
    if q.startswith('preg'):
        return 'pregnancy'
    if q.startswith('peri'):
        return 'perimenopause'
    if q.startswith('ttc'):
        return 'ttc'
    return 'cycle'


def items():
    out = []
    for loc in ('tr', 'en'):
        qs = json.load(open(os.path.join(LOC_DIR, f'{loc}.json'), encoding='utf-8'))['luna']['suggest']['q']
        for k, text in qs.items():
            if '{{n}}' in text:  # pregWeek: 4–40. haftalar
                for n in range(4, 41):
                    out.append({'locale': loc, 'mode': mode_of(k), 'template': f'{k}:{n}', 'question': text.replace('{{n}}', str(n))})
            elif '{{' not in text:
                out.append({'locale': loc, 'mode': mode_of(k), 'template': k, 'question': text})
    return out


def call(body):
    req = urllib.request.Request(URL, data=json.dumps(body).encode(), method='POST', headers={
        'Authorization': f'Bearer {KEY}', 'apikey': KEY, 'Content-Type': 'application/json', 'x-luna-prewarm': '1'})
    with urllib.request.urlopen(req, timeout=150) as r:
        return json.loads(r.read())


def main():
    all_items = items()
    total = {'created': 0, 'skipped': 0, 'failed': []}
    for i in range(0, len(all_items), 15):
        r = call({'items': all_items[i:i + 15]})
        total['created'] += r['created']; total['skipped'] += r['skipped']; total['failed'] += r['failed']
        print(f"{i + 15}/{len(all_items)} → +{r['created']} yeni, {r['skipped']} hazır, {len(r['failed'])} hata", flush=True)
    r = call({'prompts': True})
    print(f"sunucu soruları → +{r['created']} yeni, {r['skipped']} hazır, {len(r['failed'])} hata")
    total['created'] += r['created']; total['skipped'] += r['skipped']; total['failed'] += r['failed']
    print(json.dumps({'created': total['created'], 'skipped': total['skipped'], 'failed': total['failed'][:20]}, ensure_ascii=False))
    if len(total['failed']) > len(all_items) // 2:
        sys.exit(1)


if __name__ == '__main__':
    main()
