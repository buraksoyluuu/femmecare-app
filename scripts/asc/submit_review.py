"""ASC: abonelik inceleme görüntüsü yükler, abonelikleri sürümle gönderime ekler, istenirse sürümü incelemeye gönderir.
Kullanım: python submit_review.py <app_id> <screenshot> <sub_id...> [--submit]
"""
import hashlib, json, os, sys, time
import jwt, requests

API = 'https://api.appstoreconnect.apple.com/v1'
key = open(os.environ['ASC_KEY_PATH']).read()
now = int(time.time())
tok = jwt.encode({'iss': os.environ['ASC_ISSUER_ID'], 'iat': now, 'exp': now + 1100, 'aud': 'appstoreconnect-v1'},
                 key, algorithm='ES256', headers={'kid': os.environ['ASC_KEY_ID'], 'typ': 'JWT'})
S = requests.Session(); S.headers['Authorization'] = 'Bearer ' + tok

def req(m, u, ok=(), **kw):
    r = S.request(m, u if u.startswith('http') else API + u, **kw)
    if r.status_code >= 400 and r.status_code not in ok:
        print(m, u, r.status_code, r.text[:1200]); r.raise_for_status()
    return (r.json() if r.text else {}), r.status_code

args = [a for a in sys.argv[1:] if not a.startswith('--')]
app_id, shot_path, subs = args[0], args[1], args[2:]
data = open(shot_path, 'rb').read()

for sid in subs:
    sub, _ = req('GET', f'/subscriptions/{sid}')
    print('sub', sid, sub['data']['attributes']['productId'], sub['data']['attributes']['state'])
    old, code = req('GET', f'/subscriptions/{sid}/appStoreReviewScreenshot', ok=(404,))
    if code == 200 and old.get('data'):
        req('DELETE', f"/subscriptionAppStoreReviewScreenshots/{old['data']['id']}")
    s, _ = req('POST', '/subscriptionAppStoreReviewScreenshots', json={'data': {'type': 'subscriptionAppStoreReviewScreenshots',
        'attributes': {'fileName': os.path.basename(shot_path), 'fileSize': len(data)},
        'relationships': {'subscription': {'data': {'type': 'subscriptions', 'id': sid}}}}})
    s = s['data']
    for op in s['attributes']['uploadOperations']:
        requests.request(op['method'], op['url'], data=data[op['offset']:op['offset'] + op['length']],
                         headers={h['name']: h['value'] for h in op['requestHeaders']}).raise_for_status()
    req('PATCH', f"/subscriptionAppStoreReviewScreenshots/{s['id']}", json={'data': {'type': 'subscriptionAppStoreReviewScreenshots',
        'id': s['id'], 'attributes': {'uploaded': True, 'sourceFileChecksum': hashlib.md5(data).hexdigest()}}})
    print('screenshot uploaded', sid)

time.sleep(15)
for sid in subs:
    sub, _ = req('GET', f'/subscriptions/{sid}')
    print('sub state', sid, sub['data']['attributes']['state'])
    r, code = req('POST', '/subscriptionSubmissions', ok=(409,), json={'data': {'type': 'subscriptionSubmissions',
        'relationships': {'subscription': {'data': {'type': 'subscriptions', 'id': sid}}}}})
    print('subscriptionSubmission', sid, code, json.dumps(r)[:4000] if code >= 400 else 'ok')

app, _ = req('GET', f'/apps/{app_id}')
print('contentRights', app['data']['attributes'].get('contentRightsDeclaration'))
if not app['data']['attributes'].get('contentRightsDeclaration'):
    req('PATCH', f'/apps/{app_id}', json={'data': {'type': 'apps', 'id': app_id, 'attributes': {'contentRightsDeclaration': 'DOES_NOT_USE_THIRD_PARTY_CONTENT'}}})
    print('contentRights set')

if '--submit' in sys.argv:
    vers, _ = req('GET', f'/apps/{app_id}/appStoreVersions', params={'filter[platform]': 'IOS'})
    ver = next(v for v in vers['data'] if v['attributes']['appStoreState'] in ('PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED'))
    subs_r, _ = req('GET', '/reviewSubmissions', params={'filter[app]': app_id, 'filter[platform]': 'IOS', 'filter[state]': 'READY_FOR_REVIEW'})
    rs = subs_r['data'][0] if subs_r['data'] else req('POST', '/reviewSubmissions', json={'data': {'type': 'reviewSubmissions',
        'attributes': {'platform': 'IOS'}, 'relationships': {'app': {'data': {'type': 'apps', 'id': app_id}}}}})[0]['data']
    r, code = req('POST', '/reviewSubmissionItems', ok=(409,), json={'data': {'type': 'reviewSubmissionItems', 'relationships': {
        'reviewSubmission': {'data': {'type': 'reviewSubmissions', 'id': rs['id']}},
        'appStoreVersion': {'data': {'type': 'appStoreVersions', 'id': ver['id']}}}}})
    print('item', code, json.dumps(r)[:4000] if code >= 400 else 'ok')
    r, _ = req('PATCH', f"/reviewSubmissions/{rs['id']}", json={'data': {'type': 'reviewSubmissions', 'id': rs['id'], 'attributes': {'submitted': True}}})
    print('SUBMITTED', r['data']['attributes']['state'])
