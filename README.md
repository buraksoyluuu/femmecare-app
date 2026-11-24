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
