"""ASC: hazırlanan sürümün App Review notlarını (appStoreReviewDetail.notes) günceller. Demo hesap/iletişim alanlarına dokunmaz."""
import os, sys, time
import jwt, requests

API = 'https://api.appstoreconnect.apple.com/v1'
key = open(os.environ['ASC_KEY_PATH']).read()
now = int(time.time())
tok = jwt.encode({'iss': os.environ['ASC_ISSUER_ID'], 'iat': now, 'exp': now + 1100, 'aud': 'appstoreconnect-v1'},
                 key, algorithm='ES256', headers={'kid': os.environ['ASC_KEY_ID'], 'typ': 'JWT'})
S = requests.Session(); S.headers['Authorization'] = 'Bearer ' + tok
app_id, notes_file = sys.argv[1], sys.argv[2]
notes = open(notes_file, encoding='utf-8').read().strip()
vers = S.get(f'{API}/apps/{app_id}/appStoreVersions', params={'filter[platform]': 'IOS'}).json()['data']
ver = next(v for v in vers if v['attributes']['appStoreState'] in ('PREPARE_FOR_SUBMISSION', 'REJECTED', 'DEVELOPER_REJECTED', 'METADATA_REJECTED'))
r = S.get(f"{API}/appStoreVersions/{ver['id']}/appStoreReviewDetail")
d = r.json().get('data')
old = (d or {}).get('attributes', {}).get('notes') or ''
merged = notes if (not old or '--replace' in sys.argv) else (old if notes[:60] in old else old.rstrip() + '\n\n' + notes)
r = S.patch(f"{API}/appStoreReviewDetails/{d['id']}", json={'data': {'type': 'appStoreReviewDetails', 'id': d['id'], 'attributes': {'notes': merged[:4000]}}})
print('PATCH', r.status_code, r.text[:300] if r.status_code >= 400 else 'ok', 'len', len(merged))
