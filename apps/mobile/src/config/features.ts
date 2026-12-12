/**
 * Derleme zamanı özellik anahtarları (EXPO_PUBLIC_* ile build'e gömülür; uzaktan değiştirilemez).
 * Mağaza incelemesi hangi build'i onayladıysa kullanıcı da onu görür: incelemeden sonra uzaktan açma yok.
 * Kapatmak için ilgili build profilinde değeri "0" yap.
 */
const on = (v: string | undefined) => v !== '0';

export const features = {
  /** Uzmana sor (doktor/ebe yanıtı). */
  expert: on(process.env.EXPO_PUBLIC_FEATURE_EXPERT),
  /** Uzmana sorarken tahlil/ultrason belgesi yükleme. */
  expertDocs: on(process.env.EXPO_PUBLIC_FEATURE_EXPERT) && on(process.env.EXPO_PUBLIC_FEATURE_EXPERT_DOCS),
  /** Partner eşleşmesi (kod, partner ekranı, ana sayfa kartları, partner oyunları). Varsayılan KAPALI; "1" ile açılır. */
  partner: process.env.EXPO_PUBLIC_FEATURE_PARTNER === '1',
} as const;
