"""ASC durum: sürümler, inceleme gönderimleri ve (varsa) ret mesajları. Kullanım: python scripts/asc/status.py <app_id>"""
import os, sys, time
import jwt, requests

API = 'https://api.appstoreconnect.apple.com/v1'
now = int(time.time())
tok = jwt.encode({'iss': os.environ['ASC_ISSUER_ID'], 'iat': now, 'exp': now + 1100, 'aud': 'appstoreconnect-v1'},
                 open(os.environ['ASC_KEY_PATH']).read(), algorithm='ES256', headers={'kid': os.environ['ASC_KEY_ID'], 'typ': 'JWT'})
S = requests.Session(); S.headers['Authorization'] = 'Bearer ' + tok
app = sys.argv[1]
for v in S.get(f'{API}/apps/{app}/appStoreVersions', params={'limit': 5}).json().get('data', []):
    a = v['attributes']; print('SÜRÜM', a['platform'], a['versionString'], a['appStoreState'], a.get('createdDate'))
r = S.get(f'{API}/reviewSubmissions', params={'filter[app]': app, 'limit': 5})
for s in r.json().get('data', []):
    a = s['attributes']; print('GÖNDERİM', s['id'], a.get('state'), a.get('submittedDate'), a.get('platform'))
    items = S.get(f"{API}/reviewSubmissions/{s['id']}/items").json().get('data', [])
    for it in items: print('   öğe', it['attributes'].get('state'), it.get('relationships', {}).keys())
# Ret ayrıntıları (Resolution Center) public API'de yok; uygulama bazında "appStoreReviewDetail" ve beta inceleme:
for b in S.get(f'{API}/betaAppReviewSubmissions', params={'filter[build]': ','.join(x['id'] for x in S.get(f'{API}/builds', params={'filter[app]': app, 'limit': 5, 'sort': '-uploadedDate'}).json().get('data', []))}).json().get('data', []):
    print('BETA İNCELEME', b['id'], b['attributes'].get('betaReviewState'), b['attributes'].get('submittedDate'))
for b in S.get(f'{API}/builds', params={'filter[app]': app, 'limit': 5, 'sort': '-uploadedDate'}).json().get('data', []):
    a = b['attributes']; print('BUILD', a['version'], a.get('processingState'), a.get('uploadedDate'))
