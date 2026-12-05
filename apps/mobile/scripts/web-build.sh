#!/usr/bin/env bash
# Web test sürümü (Cloudflare Pages: femmecare-app.pages.dev).
# Cloudflare Pages "node_modules" adlı klasörleri yayınlamaz; Expo fontları assets/node_modules altına koyar.
# Bu yüzden klasörü yeniden adlandırıp derlenmiş dosyalardaki yolları güncelliyoruz.
set -euo pipefail
export EXPO_PUBLIC_SUPABASE_URL="${EXPO_PUBLIC_SUPABASE_URL:-https://uprttltlpjciwizmsvsi.supabase.co}"
export EXPO_PUBLIC_SUPABASE_ANON_KEY="${EXPO_PUBLIC_SUPABASE_ANON_KEY:-sb_publishable_C-KalZ3kjqWvpKINYgNPng_Bwzs_fTB}"
npx expo export -p web --output-dir dist
if [ -d dist/assets/node_modules ]; then
  mv dist/assets/node_modules dist/assets/nm
  grep -rl "assets/node_modules/" dist --include=*.js --include=*.html --include=*.css | xargs -r sed -i 's#assets/node_modules/#assets/nm/#g'
fi
