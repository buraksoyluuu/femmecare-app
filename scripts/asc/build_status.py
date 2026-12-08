"""ASC: prod uygulamanın build durumunu gösterir; --attach ile en son VALID build'i hazırlanan sürüme bağlar.
Kullanım: python build_status.py <app_id> [--attach]
"""
import os, sys, time
import jwt, requests

API = 'https://api.appstoreconnect.apple.com/v1'
key = open(os.environ['ASC_KEY_PATH']).read()
now = int(time.time())
tok = jwt.encode({'iss': os.environ['ASC_ISSUER_ID'], 'iat': now, 'exp': now + 1100, 'aud': 'appstoreconnect-v1'},
                 key, algorithm='ES256', headers={'kid': os.environ['ASC_KEY_ID'], 'typ': 'JWT'})
S = requests.Session(); S.headers['Authorization'] = 'Bearer ' + tok

def req(m, u, **kw):
    r = S.request(m, API + u, **kw)
    if r.status_code >= 400:
        print(m, u, r.status_code, r.text[:800]); r.raise_for_status()
    return r.json() if r.text else {}

app_id = sys.argv[1]
builds = req('GET', '/builds', params={'filter[app]': app_id, 'sort': '-uploadedDate', 'limit': 5,
                                       'fields[builds]': 'version,processingState,uploadedDate,usesNonExemptEncryption'})['data']
for b in builds:
    a = b['attributes']; print('build', b['id'], a['version'], a['processingState'], a['uploadedDate'], 'nonExempt=', a.get('usesNonExemptEncryption'))
vers = req('GET', f'/apps/{app_id}/appStoreVersions', params={'filter[platform]': 'IOS'})['data']
for v in vers:
    print('version', v['id'], v['attributes']['versionString'], v['attributes']['appStoreState'])
if '--attach' in sys.argv:
    valid = next((b for b in builds if b['attributes']['processingState'] == 'VALID'), None)
    ver = next((v for v in vers if v['attributes']['appStoreState'] in ('PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED')), None)
    if not valid or not ver:
        print('ATTACH_SKIPPED valid=', bool(valid), 'version=', bool(ver)); sys.exit(0)
    req('PATCH', f"/appStoreVersions/{ver['id']}/relationships/build", json={'data': {'type': 'builds', 'id': valid['id']}})
    print('ATTACHED', valid['attributes']['version'], '->', ver['attributes']['versionString'])
if '--beta' in sys.argv:
    valid = next((b for b in builds if b['attributes']['processingState'] == 'VALID'), None)
    for g in req('GET', '/betaGroups', params={'filter[app]': app_id})['data']:
        print('group', g['attributes']['name'], 'allBuilds=', g['attributes'].get('hasAccessToAllBuilds'))
        if g['attributes'].get('isInternalGroup') and valid and not g['attributes'].get('hasAccessToAllBuilds'):
            req('POST', f"/betaGroups/{g['id']}/relationships/builds", json={'data': [{'type': 'builds', 'id': valid['id']}]})
            n = len(req('GET', f"/betaGroups/{g['id']}/betaTesters")['data'])
            print('BETA', g['attributes']['name'], 'build', valid['attributes']['version'], 'testers', n)
