/**
 * Ödüllü video (Luna +1 soru, günde 1) ve reklam alanları.
 * Reklam SDK'sı (AdMob) hesabı açılıp kimlikleri app.config'e eklenince burası gerçek SDK'ya bağlanır.
 * O zamana kadar ödüllü video sunulmaz — izlenmeden ödül verilmez.
 */
export const rewardedAvailable = false;

export async function showRewarded(): Promise<boolean> {
  return false;
}
