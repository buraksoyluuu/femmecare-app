"""App Store Connect: sürüm lokalizasyonuna iPhone ekran görüntüsü yükler.
Kullanım: python upload_screenshots.py <app_id> <locale> <display_type> <dosya...>
Ortam: ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_PATH
"""
import hashlib, os, sys, time
import jwt, requests

API = 'https://api.appstoreconnect.apple.com/v1'

def token():
    key = open(os.environ['ASC_KEY_PATH']).read()
    now = int(time.time())
    return jwt.encode({'iss': os.environ['ASC_ISSUER_ID'], 'iat': now, 'exp': now + 1100, 'aud': 'appstoreconnect-v1'},
                      key, algorithm='ES256', headers={'kid': os.environ['ASC_KEY_ID'], 'typ': 'JWT'})

S = requests.Session()
S.headers['Authorization'] = 'Bearer ' + token()

def req(method, url, **kw):
    r = S.request(method, url if url.startswith('http') else API + url, **kw)
    if r.status_code >= 400:
        print(method, url, r.status_code, r.text[:800]); r.raise_for_status()
    return r.json() if r.text else {}

app_id, locale, display_type, files = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
vers = req('GET', f'/apps/{app_id}/appStoreVersions', params={'filter[platform]': 'IOS'})['data']
ver = next(v for v in vers if v['attributes']['appStoreState'] in ('PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED'))
print('version', ver['id'], ver['attributes']['versionString'])
locs = req('GET', f"/appStoreVersions/{ver['id']}/appStoreVersionLocalizations")['data']
loc = next(l for l in locs if l['attributes']['locale'] == locale)
sets = req('GET', f"/appStoreVersionLocalizations/{loc['id']}/appScreenshotSets")['data']
sset = next((s for s in sets if s['attributes']['screenshotDisplayType'] == display_type), None)
if sset:
    for shot in req('GET', f"/appScreenshotSets/{sset['id']}/appScreenshots")['data']:
        req('DELETE', f"/appScreenshots/{shot['id']}")
else:
    sset = req('POST', '/appScreenshotSets', json={'data': {'type': 'appScreenshotSets', 'attributes': {'screenshotDisplayType': display_type},
        'relationships': {'appStoreVersionLocalization': {'data': {'type': 'appStoreVersionLocalizations', 'id': loc['id']}}}}})['data']
for f in files:
    data = open(f, 'rb').read()
    shot = req('POST', '/appScreenshots', json={'data': {'type': 'appScreenshots', 'attributes': {'fileName': os.path.basename(f), 'fileSize': len(data)},
        'relationships': {'appScreenshotSet': {'data': {'type': 'appScreenshotSets', 'id': sset['id']}}}}})['data']
    for op in shot['attributes']['uploadOperations']:
        chunk = data[op['offset']:op['offset'] + op['length']]
        r = requests.request(op['method'], op['url'], data=chunk, headers={h['name']: h['value'] for h in op['requestHeaders']})
        r.raise_for_status()
    req('PATCH', f"/appScreenshots/{shot['id']}", json={'data': {'type': 'appScreenshots', 'id': shot['id'],
        'attributes': {'uploaded': True, 'sourceFileChecksum': hashlib.md5(data).hexdigest()}}})
    print('uploaded', f)
print('done')
