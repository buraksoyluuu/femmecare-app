# FemmeCare

Döngü, gebelik ve perimenopoz takip uygulaması. iOS + Android (React Native + Expo), backend Supabase.

## Yapı

```
apps/mobile/        Expo (SDK 58) + Expo Router + TypeScript
supabase/migrations SQL şema + RLS (dev ve prod aynı migration'larla kurulur)
```

## Ortamlar

| | Dev | Prod |
|---|---|---|
| Uygulama adı | FemmeCare Dev | FemmeCare |
| Bundle ID | app.femmecare.pair.dev | app.femmecare.pair |
| Supabase | `femmecare` (uprttltlpjciwizmsvsi, eu-central-1) | henüz kurulmadı |
| EAS profili | development / preview | production |

Varyant `APP_VARIANT` ile seçilir (`app.config.ts`).

## Başlangıç

```bash
cd apps/mobile
cp .env.example .env          # anon key'i Supabase panelinden doldur
npm install
npx expo start
```

Native modüller (Apple ile giriş vb.) Expo Go'da çalışmaz; development build gerekir:
`npx eas-cli@latest build --profile development --platform ios`

## Veritabanı

```bash
npx supabase link --project-ref uprttltlpjciwizmsvsi
npx supabase db push
```

## Açık notlar

- ⚖️ OB2 rıza metni, KVKK aydınlatma metni, yurt dışı aktarım (EU bölgesi) — hukuk onayı bekliyor.
- ⚕️ Tahmin kuralları ve sağlık metinleri — jinekolog onayı bekliyor.
- Oturum depolaması canlıdan önce şifreli depolamaya taşınacak (`src/lib/supabase.ts`).
- Tema token'ları geçici; Figma değişkenlerinden güncellenecek.

## CI

### Supabase migration'ları (dev)
`.github/workflows/supabase-migrate.yml` — `supabase/migrations/**` değişince otomatik `db push`.
İlk çalıştırmada Actions → "Supabase migrations (dev)" → Run workflow → **baseline = true** (SQL editörden uygulanan ilk 4 migration'ı işaretler).

Secrets: `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_DEV_PROJECT_REF`.

### iOS → TestFlight
`.github/workflows/testflight.yml` (elle tetiklenir). Build `testflight` profili: "FemmeCare Dev" (`app.femmecare.pair.dev`), dev Supabase.

Secrets: `EXPO_TOKEN`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` (.p8 içeriği), `APPLE_TEAM_ID`, `ASC_APP_ID`,
`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

## Yönetim paneli (`apps/admin`)
Vite + React, doğrudan Supabase'e bağlı. Roller: admin · editör · uzman (tıbbi onay) · moderatör.
```bash
cd apps/admin && cp .env.example .env.local   # VITE_SUPABASE_ANON_KEY'i doldur
npm install && npm run dev
```
İlk kurulum: uygulamadan e-postayla hesap aç → panelde giriş yap → "İlk admin ol".

Yayın: Cloudflare Pages (`femmecare-admin.pages.dev`), `admin.yml` ile otomatik. Secrets: `CLOUDFLARE_API_TOKEN` (Pages: Edit), `CLOUDFLARE_ACCOUNT_ID`. Ek koruma: Cloudflare Zero Trust → Access ile yalnızca ekip e-postalarına izin ver.
