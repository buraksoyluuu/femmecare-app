import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Ortamlar: APP_VARIANT=development | production
 * - development: "FemmeCare Dev", app.femmecare.pair.dev, dev Supabase projesi
 * - production:  "FemmeCare",     app.femmecare.pair,     prod Supabase projesi (henüz kurulmadı)
 * İki varyant aynı cihaza yan yana kurulabilir.
 */
const VARIANT = process.env.APP_VARIANT ?? 'development';
const IS_PROD = VARIANT === 'production';

const BUNDLE_ID_BASE = 'app.femmecare.pair';
const EAS_PROJECT_ID = '9e3faa55-f32f-4869-9bf1-b4bda081f406';

const WIDGETS_PLUGIN = [
      'expo-widgets',
      {
        widgets: [
          {
            name: 'HotFlashWidget',
            displayName: 'Sıcak basması +1',
            description: 'Uygulamayı açmadan sıcak basması kaydet.',
            ios: {
              supportedFamilies: ['accessoryCircular', 'accessoryRectangular', 'systemSmall'],
              initialLayout: './src/widgets/HotFlashWidget.tsx',
            },
            android: null,
          },
        ],
      },
    ] as [string, Record<string, unknown>];

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: IS_PROD ? 'FemmeCare' : 'FemmeCare Dev',
  slug: 'femmecare',
  scheme: IS_PROD ? 'femmecare' : 'femmecare-dev',
  version: '1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  ios: {
    bundleIdentifier: IS_PROD ? BUNDLE_ID_BASE : `${BUNDLE_ID_BASE}.dev`,
    // Firebase Analytics (yalnızca prod): istemci yapılandırması, gizli değil.
    ...(IS_PROD ? { googleServicesFile: './GoogleService-Info.prod.plist' } : {}),
    supportsTablet: false,
    usesAppleSignIn: true,
    config: { usesNonExemptEncryption: false },
  },
  android: {
    package: IS_PROD ? BUNDLE_ID_BASE : `${BUNDLE_ID_BASE}.dev`,
    // Play fotoğraf/video izin politikası: galeri okuma izni istenmez; görsel kaydı Android'de paylaşım sayfasıyla, belge seçimi sistem seçicisiyle yapılır.
    blockedPermissions: [
      'android.permission.READ_MEDIA_IMAGES',
      'android.permission.READ_MEDIA_VIDEO',
      'android.permission.READ_MEDIA_AUDIO',
      'android.permission.READ_MEDIA_VISUAL_USER_SELECTED',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.ACCESS_MEDIA_LOCATION',
    ],
    // FCM (sunucu push): EAS "file" ortam değişkeni GOOGLE_SERVICES_JSON yüklenince Android push token alınır.
    // Prod paketi (app.femmecare.pair) için Firebase'de ayrı Android uygulaması gerekir: GOOGLE_SERVICES_JSON_PROD yüklenene kadar prod build FCM'siz derlenir
    // (dev dosyasında prod paket adı olmadığı için Gradle 'processReleaseGoogleServices' adımında düşüyordu).
    // Prod: repodaki google-services.prod.json (Firebase istemci yapılandırması; gizli değil). Dev: EAS dosya değişkeni.
    ...(IS_PROD
      ? { googleServicesFile: process.env.GOOGLE_SERVICES_JSON_PROD || './google-services.prod.json' }
      : process.env.GOOGLE_SERVICES_JSON
        ? { googleServicesFile: process.env.GOOGLE_SERVICES_JSON as string }
        : {}),
    adaptiveIcon: {
      backgroundImage: './assets/android-icon-background.png',
      foregroundImage: './assets/android-icon-foreground.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
  },
  web: { favicon: './assets/favicon.png' },
  plugins: [
    './plugins/withGradleMemory',
    'expo-router',
    'expo-localization',
    'expo-secure-store',
    'expo-font',
    'expo-apple-authentication',
    'expo-notifications',
    ['expo-local-authentication', { faceIDPermission: 'FemmeCare, uygulama kilidi açıkken verilerini korumak için Face ID kullanır.' }],
    // Firebase Analytics yalnızca prod derlemede (dev'de yapılandırma dosyası yok).
    ...(IS_PROD
      ? ([
          '@react-native-firebase/app',
          // Crashlytics: yerel (native) çökmeler + JS hataları. ⚖️ Sağlık verisi eklenmez; Gizlilik anahtarına bağlı.
          '@react-native-firebase/crashlytics',
          // RNFB 27: Firebase iOS SDK 13+ yalnızca SPM; SPM + statik bağlama desteklenmiyor → dinamik framework.
          ['expo-build-properties', { ios: { useFrameworks: 'dynamic' } }],
        ] as (string | [string, Record<string, unknown>])[])
      : []),
    '@react-native-community/datetimepicker',
    // Reklam (AdMob): yalnızca kişiselleştirilmemiş, bağlamsal reklam. Kimlikler AdMob hesabı buraksoyluu@gmail.com (FemmeCare & Pair).
    [
      'react-native-google-mobile-ads',
      {
        androidAppId: process.env.ADMOB_ANDROID_APP_ID ?? 'ca-app-pub-4872066441384078~9471817752',
        iosAppId: process.env.ADMOB_IOS_APP_ID ?? 'ca-app-pub-4872066441384078~8158736088',
        delayAppMeasurementInit: true,
      },
    ],
    // PM6 kilit ekranı widget'ı (App Group: group.<bundle id>, Apple Developer'da tanımlı). FC_WIDGETS=0 ile kapatılır.
    ...(process.env.FC_WIDGETS !== '0' ? [WIDGETS_PLUGIN] : []),
    [
      'expo-media-library',
      {
        photosPermission: 'Bebeğinin haftalık kartını galerine kaydedebilmek için.',
        savePhotosPermission: 'Bebeğinin haftalık kartını galerine kaydedebilmek için.',
        isAccessMediaLocationEnabled: false,
        granularPermissions: ['photo'],
      },
    ],
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: '#F5F3F3',
      },
    ],
  ],
  experiments: { typedRoutes: true },
  extra: {
    appVariant: VARIANT,
    // B-26b: Google OAuth istemci kimlikleri (gizli değil). iOS: PKCE ile doğrudan Google; Android: Credential Manager (web istemcisi).
    googleWebClientId: '507470702303-1b94qe6ob17m81741u1tfn8o3rfrd37h.apps.googleusercontent.com',
    googleIosClientId: IS_PROD
      ? '507470702303-k0tfighggi4d9gmh8a7et8grau92rh6b.apps.googleusercontent.com'
      : '507470702303-5blgp3iiebi8lbtaiqhqehpmcqcrlc1j.apps.googleusercontent.com',
    eas: { projectId: EAS_PROJECT_ID },
  },
  updates: { url: `https://u.expo.dev/${EAS_PROJECT_ID}` },
  runtimeVersion: { policy: 'appVersion' },
});
