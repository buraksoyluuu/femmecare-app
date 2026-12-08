/** B-39: Hekime gidecek dosyanın adı okunur olsun: FemmeCare-Dongu-Karnesi-Aralik-2026.pdf */
const TR_MONTHS = ['Ocak', 'Subat', 'Mart', 'Nisan', 'Mayis', 'Haziran', 'Temmuz', 'Agustos', 'Eylul', 'Ekim', 'Kasim', 'Aralik'];
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function pdfFileName(lang: string, now = new Date()): string {
  const tr = lang === 'tr';
  const m = (tr ? TR_MONTHS : EN_MONTHS)[now.getMonth()];
  return `${tr ? 'FemmeCare-Dongu-Karnesi' : 'FemmeCare-Cycle-Report'}-${m}-${now.getFullYear()}.pdf`;
}
