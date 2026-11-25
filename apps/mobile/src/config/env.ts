import Constants from 'expo-constants';

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Eksik ortam değişkeni: ${name}. apps/mobile/.env dosyasını kontrol et.`);
  }
  return value;
}

export const env = {
  appVariant: (Constants.expoConfig?.extra?.appVariant as string) ?? 'development',
  supabaseUrl: required('EXPO_PUBLIC_SUPABASE_URL', process.env.EXPO_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: required('EXPO_PUBLIC_SUPABASE_ANON_KEY', process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY),
  // RevenueCat genel SDK anahtarları (gizli değil). Boşsa PRO satın alma kapalı görünür.
  revenuecatIos: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? '',
  revenuecatAndroid: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? '',
} as const;

export const isProd = env.appVariant === 'production';
