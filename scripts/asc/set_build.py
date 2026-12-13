"""Düzenlenebilir sürüme verilen build numarasını bağlar. Kullanım: python scripts/asc/set_build.py <app_id> <build_no>"""
import os, sys, time
import jwt, requests
API = 'https://api.appstoreconnect.apple.com/v1'
now = int(time.time())
tok = jwt.encode({'iss': os.environ['ASC_ISSUER_ID'], 'iat': now, 'exp': now + 1100, 'aud': 'appstoreconnect-v1'},
                 open(os.environ['ASC_KEY_PATH']).read(), algorithm='ES256', headers={'kid': os.environ['ASC_KEY_ID'], 'typ': 'JWT'})
S = requests.Session(); S.headers['Authorization'] = 'Bearer ' + tok
app, no = sys.argv[1], sys.argv[2]
ver = next(v for v in S.get(f'{API}/apps/{app}/appStoreVersions', params={'filter[platform]': 'IOS'}).json()['data']
           if v['attributes']['appStoreState'] in ('PREPARE_FOR_SUBMISSION', 'REJECTED', 'DEVELOPER_REJECTED', 'METADATA_REJECTED'))
b = S.get(f'{API}/builds', params={'filter[app]': app, 'filter[version]': no, 'limit': 1}).json()['data'][0]
r = S.patch(f"{API}/appStoreVersions/{ver['id']}/relationships/build", json={'data': {'type': 'builds', 'id': b['id']}})
print('build', no, '→ sürüm', ver['attributes']['versionString'], r.status_code, r.text[:300])
