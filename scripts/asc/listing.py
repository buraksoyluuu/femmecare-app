"""ASC mağaza metinleri: store/listing.json → ad/alt başlık (appInfo) + açıklama/anahtar kelime/tanıtım (düzenlenebilir sürüm).
Kullanım: python scripts/asc/listing.py <app_id> [--apply]   (varsayılan: yalnızca farkları gösterir)"""
import json, os, sys, time
import jwt, requests

API = 'https://api.appstoreconnect.apple.com/v1'
key = open(os.environ['ASC_KEY_PATH']).read()
now = int(time.time())
tok = jwt.encode({'iss': os.environ['ASC_ISSUER_ID'], 'iat': now, 'exp': now + 1100, 'aud': 'appstoreconnect-v1'},
                 key, algorithm='ES256', headers={'kid': os.environ['ASC_KEY_ID'], 'typ': 'JWT'})
S = requests.Session(); S.headers['Authorization'] = 'Bearer ' + tok
app_id = sys.argv[1]; apply = '--apply' in sys.argv
L = json.load(open('store/listing.json', encoding='utf-8'))
LOC = {'tr': 'tr', 'en': 'en-US'}
EDITABLE = ('PREPARE_FOR_SUBMISSION', 'REJECTED', 'DEVELOPER_REJECTED', 'METADATA_REJECTED')


def patch(kind, obj_id, attrs, old):
    diff = {k: v for k, v in attrs.items() if (old.get(k) or '') != v}
    for k, v in diff.items():
        print(f"  {kind}.{k}: {repr((old.get(k) or '')[:60])} → {repr(v[:60])}")
    if diff and apply:
        r = S.patch(f'{API}/{kind}/{obj_id}', json={'data': {'type': kind, 'id': obj_id, 'attributes': diff}})
        print('  PATCH', r.status_code, r.text[:300] if r.status_code >= 400 else 'ok')
    return diff


infos = S.get(f'{API}/apps/{app_id}/appInfos').json()['data']
info = next((i for i in infos if i['attributes'].get('appStoreState') in EDITABLE or i['attributes'].get('state') in ('PREPARE_FOR_SUBMISSION', 'WAITING_FOR_REVIEW', 'READY_FOR_DISTRIBUTION')), infos[0])
il = {x['attributes']['locale']: x for x in S.get(f"{API}/appInfos/{info['id']}/appInfoLocalizations").json()['data']}
vers = S.get(f'{API}/apps/{app_id}/appStoreVersions', params={'filter[platform]': 'IOS'}).json()['data']
ver = next((v for v in vers if v['attributes']['appStoreState'] in EDITABLE), None)
vl = {x['attributes']['locale']: x for x in S.get(f"{API}/appStoreVersions/{ver['id']}/appStoreVersionLocalizations").json()['data']} if ver else {}
print('Sürüm:', ver['attributes']['versionString'] if ver else 'düzenlenebilir sürüm yok (yalnızca tanıtım metni)')
for lang, loc in LOC.items():
    a = L[lang]['appstore']; print(f'[{loc}]')
    if loc in il:
        patch('appInfoLocalizations', il[loc]['id'], {'name': a['name'], 'subtitle': a['subtitle'], **({'privacyPolicyUrl': L['privacy_url']} if L.get('privacy_url') else {})}, il[loc]['attributes'])
    else:
        print('  appInfo yerelleştirmesi yok:', loc)
    if loc in vl:
        attrs = {'promotionalText': a['promotional_text']}
        if ver: attrs.update({'description': a['description'], 'keywords': a['keywords']})
        patch('appStoreVersionLocalizations', vl[loc]['id'], attrs, vl[loc]['attributes'])
print('UYGULANDI' if apply else 'Önizleme (değişiklik yapılmadı). Uygulamak için apply=true.')
