"""Migration'ları Supabase Management API ile uygular (DB şifresi gerekmez). CLI ile aynı kayıt tablosunu kullanır.
Kullanım: SUPABASE_ACCESS_TOKEN=… PROJECT_REF=… python3 -I scripts/apply_migrations_api.py supabase/migrations"""
import json, os, pathlib, sys, time, urllib.request, urllib.error

REF, TOKEN = os.environ['PROJECT_REF'], os.environ['SUPABASE_ACCESS_TOKEN']
URL = f'https://api.supabase.com/v1/projects/{REF}/database/query'


def q(sql):
    for attempt in range(3):
        req = urllib.request.Request(URL, data=json.dumps({'query': sql}).encode(), method='POST',
                                     headers={'Authorization': f'Bearer {TOKEN}', 'Content-Type': 'application/json'})
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                return json.loads(r.read() or b'[]')
        except urllib.error.HTTPError as e:
            body = e.read().decode()[:1500]
            if e.code in (429, 502, 503, 504) and attempt < 2:
                time.sleep(5 * (attempt + 1)); continue
            raise SystemExit(f'HTTP {e.code}: {body}')


q("create schema if not exists supabase_migrations; create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);")
done = {r['version'] for r in q('select version from supabase_migrations.schema_migrations')}
files = sorted(pathlib.Path(sys.argv[1]).glob('*.sql'))
todo = [f for f in files if f.name.split('_', 1)[0] not in done]
print(f'{len(files)} migration, {len(done)} uygulanmış, {len(todo)} uygulanacak')
for f in todo:
    v, name = f.stem.split('_', 1)
    sql = f.read_text()
    lit = lambda s: "'" + s.replace("'", "''") + "'"
    q(f"begin;\n{sql}\n;\ninsert into supabase_migrations.schema_migrations (version, name, statements) values ({lit(v)}, {lit(name)}, array[]::text[]);\ncommit;")
    print('✓', f.name)
print('Tamam')
