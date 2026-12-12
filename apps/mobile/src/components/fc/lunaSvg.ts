/**
 * Luna maskotu (Figma FC/Luna 151:2082 ve M2 "Luna'nın halleri") — vektör çizim, SVG metni olarak üretilir.
 * Saf fonksiyon: hem uygulamada (SvgXml) hem testte/önizlemede aynı çıktı kullanılır.
 * viewBox 0 0 200 200. Geometri Figma bileşenlerinden birebir (12 Aralık 2026, B-50).
 */

export type LunaLook = 'plain' | 'period' | 'follicular' | 'ovulation' | 'luteal' | 'pregnancy' | 'pro';
export type LunaColor = 'pink' | 'lilac' | 'peach' | 'mint';
export type LunaBg = 'none' | 'rose' | 'lavender' | 'mint' | 'sunset' | 'night';

export const LUNA_COLORS: Record<LunaColor, [string, string]> = {
  pink: ['#F49AAE', '#D9617A'], // Figma FC/Luna gövde degradesi
  lilac: ['#C9B0F7', '#8B5CF6'],
  peach: ['#FBB98F', '#E8774F'],
  mint: ['#97E2C4', '#3FAE84'],
};

export const LUNA_BGS: Record<Exclude<LunaBg, 'none'>, [string, string]> = {
  rose: ['#FDE9EC', '#F8D3DC'],
  lavender: ['#EEE4FA', '#DCCBF7'],
  mint: ['#E3F6EE', '#CBEEDD'],
  sunset: ['#FFE8CC', '#F9C9A8'],
  night: ['#3B2A7A', '#1E1747'],
};

// ——— Figma FC/Luna (151:2082) bileşenlerinden birebir geometri (12 Aralık 2026 dışa aktarımı) ———
const INK = '#1B1F32';
const BODY =
  'M110.5 30.6998C95.6839 28.6862 80.6012 30.9736 67.0484 37.2896C53.4955 43.6056 42.0436 53.6839 34.0565 66.3243C26.0695 78.9647 21.8839 93.6344 21.9984 108.586C22.1128 123.538 26.5224 138.142 34.702 150.659C42.8816 163.175 54.4864 173.077 68.1343 179.185C81.7823 185.293 96.8982 187.349 111.682 185.109C126.465 182.869 140.294 176.427 151.519 166.55C162.745 156.673 170.896 143.778 175 129.4C162.082 134.736 147.706 135.396 134.354 131.264C121.002 127.132 109.511 118.468 101.865 106.768C94.2187 95.068 90.8973 81.0656 92.4739 67.1778C94.0504 53.29 100.426 40.3884 110.5 30.6998Z';
const TIP =
  '<path d="M104 34C98.0002 24 102 14 112 10C118 20 114 30 104 34Z" fill="#7828E0"/><circle cx="109" cy="20" r="2" fill="white" fill-opacity="0.8"/>';
const blush = '<ellipse cx="40" cy="128" rx="7" ry="4.5" fill="#FF7E95" fill-opacity="0.8"/><ellipse cx="92" cy="138" rx="7" ry="4.5" fill="#FF7E95" fill-opacity="0.8"/>';
const eyesOpen = () =>
  `<ellipse cx="52" cy="112" rx="6" ry="7.5" fill="${INK}"/><circle cx="54" cy="109" r="2.2" fill="white"/><ellipse cx="80" cy="120" rx="6" ry="7.5" fill="${INK}"/><circle cx="82" cy="117" r="2.2" fill="white"/>`;
const eyesClosed = `<path d="M46 112C50 116 54 116 58 112" stroke-width="3" stroke-linecap="round" stroke="${INK}"/><path d="M74 120C78 124 82 124 86 120" stroke-width="3" stroke-linecap="round" stroke="${INK}"/>`;
const eyesHappy = `<path d="M46 114C50 108.667 54 108.667 58 114" stroke-width="3" stroke-linecap="round" stroke="${INK}"/><path d="M74 122C78 116.667 82 116.667 86 122" stroke-width="3" stroke-linecap="round" stroke="${INK}"/>`;
const eyesSleepy = `<path d="M46 112H58" stroke-width="3" stroke-linecap="round" stroke="${INK}"/><path d="M47 112C50.3333 115.333 53.6667 115.333 57 112Z" fill="${INK}"/><path d="M74 120H86" stroke-width="3" stroke-linecap="round" stroke="${INK}"/><path d="M75 120C78.3333 123.333 81.6667 123.333 85 120Z" fill="${INK}"/>`;
const smile = `<path d="M60 132C64.6667 136.667 69.3333 137.333 74 134" stroke-width="2.8" stroke-linecap="round" stroke="${INK}"/>`;
const grin = `<path d="M58 131C64 139 70 139.667 76 133L58 131Z" fill="${INK}"/>`;
const sparkle = (x: number, y: number, r: number) =>
  `<path d="M${x} ${y - r}L${x + r * 0.2} ${y - r * 0.3}L${x + r * 0.7} ${y}L${x + r * 0.2} ${y + r * 0.3}L${x} ${y + r}L${x - r * 0.2} ${y + r * 0.3}L${x - r * 0.7} ${y}L${x - r * 0.2} ${y - r * 0.3}Z" fill="#FFC94D"/>`;
const star = (x: number, y: number, s: number, c: string) =>
  `<path d="M${x} ${y - s} Q${x + s * 0.18} ${y - s * 0.18} ${x + s} ${y} Q${x + s * 0.18} ${y + s * 0.18} ${x} ${y + s} Q${x - s * 0.18} ${y + s * 0.18} ${x - s} ${y} Q${x - s * 0.18} ${y - s * 0.18} ${x} ${y - s} Z" fill="${c}"/>`;
const heart = (x: number, y: number, s: number, c: string) =>
  `<path d="M${x} ${y + s * 0.9} C${x - s * 1.4} ${y - s * 0.1} ${x - s * 0.6} ${y - s * 1.1} ${x} ${y - s * 0.3} C${x + s * 0.6} ${y - s * 1.1} ${x + s * 1.4} ${y - s * 0.1} ${x} ${y + s * 0.9} Z" fill="${c}"/>`;

/** Faza göre hal (Figma Görünüm=Regl/Foliküler/Yumurtlama/Luteal/Gebelik). */
function look(l: LunaLook): { face: string; front: string; back: string } {
  switch (l) {
    case 'period':
      return {
        face: eyesClosed + smile + blush,
        back: '<path d="M150 96H162L150 110H162" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke="#6D7BD8"/><path d="M168 76H176L168 86H176" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" stroke="#6D7BD8"/>',
        // sıcak kompres torbası
        front: '<rect x="44" y="150" width="46" height="34" rx="12" fill="#E0566F"/><rect x="58" y="144" width="18" height="10" rx="4" fill="#C0304F"/><path d="M54 164C62.6667 169.333 71.3333 169.333 80 164" stroke-width="2.5" stroke-linecap="round" stroke="white"/>',
      };
    case 'follicular':
      return { face: eyesOpen() + grin + blush, back: '', front: '<path d="M160 120L164 130L174 134L164 138L160 148L156 138L146 134L156 130L160 120Z" fill="#FFC94D"/>' + sparkle(176, 80, 10) + sparkle(20, 80, 10) };
    case 'ovulation':
      return {
        face: eyesHappy + grin + blush,
        back: '<defs><radialGradient id="lglow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(72 112) scale(92)"><stop stop-color="#C9A6FF" stop-opacity="0.9"/><stop offset="1" stop-color="#C9A6FF" stop-opacity="0"/></radialGradient></defs><circle cx="72" cy="112" r="92" fill="url(#lglow)" fill-opacity="0.7"/>',
        front: '<path d="M150 150C150 140 164 140 164 150C164 160 150 168 150 168C150 168 136 160 136 150C136 140 150 140 150 150Z" fill="#B794F6"/>',
      };
    case 'luteal':
      return {
        face: eyesSleepy + smile + blush,
        back: '',
        // bitki çayı fincanı
        front: '<path d="M48 156H88V170C88 177.7 81.7 184 74 184H62C54.3 184 48 177.7 48 170V156Z" fill="white" stroke-width="2" stroke="#C9CCD6"/><path d="M88 160C94.6667 160 98 162.667 98 168C98 173.333 94.6667 176 88 176" stroke-width="3" stroke="#C9CCD6"/><path d="M60 148C57.3 142.7 58 138 62 134M72 148C69.3 142.7 70 138 74 134" stroke-width="2.5" stroke-linecap="round" stroke="#B0B5C3"/>',
      };
    case 'pregnancy':
      return {
        face: eyesHappy + smile + blush,
        back: '',
        // yıldız bebek
        front: '<path d="M68 150L75 164L90 166L79 176L82 191L68 184L54 191L57 176L46 166L61 164L68 150Z" fill="#FFD166" stroke-width="2" stroke-linejoin="round" stroke="#F2B43A"/><circle cx="64" cy="170" r="1.6" fill="#1B1F32"/><circle cx="73" cy="170" r="1.6" fill="#1B1F32"/>',
      };
    case 'pro':
      return { face: eyesOpen() + grin + blush, back: '', front: star(160, 140, 9, '#B794F6') + star(30, 72, 6, '#B794F6') };
    default:
      return { face: eyesOpen() + smile + blush, back: '', front: '' };
  }
}

/** Dolap aksesuarları (Figma Görünüm=Atkı/Gözlük/Çiçek tacı/Kulaklık/Uyku şapkası/Fiyonk/Kapüşonlu mont/Kahve). Kimlikler rewards WARDROBE ile aynı. */
const ACCESSORY: Record<string, { back?: string; front: string }> = {
  scarf: {
    front: '<path d="M28 150C53.3333 164.667 81.3333 168 112 160L114 172C82 181.333 52 178 24 162L28 150Z" fill="#7828E0"/><path d="M96 166L104 196L118 192L110 164L96 166Z" fill="#9B5CF0"/>',
  },
  glasses: {
    front: `<circle cx="52" cy="112" r="12" stroke-width="3" stroke="${INK}"/><circle cx="82" cy="120" r="12" stroke-width="3" stroke="${INK}"/><path d="M63 114L71 117" stroke-width="3" stroke="${INK}"/>`,
  },
  crown: {
    front:
      '<circle cx="40" cy="62" r="8" fill="#FFD166"/><circle cx="58" cy="50" r="9" fill="#FF8FA3"/><circle cx="78" cy="42" r="8" fill="#B794F6"/><circle cx="96" cy="37" r="7" fill="#7FD1AE"/>' +
      '<circle cx="40" cy="62" r="3" fill="white"/><circle cx="58" cy="50" r="3" fill="white"/><circle cx="78" cy="42" r="3" fill="white"/><circle cx="96" cy="37" r="2.5" fill="white"/>',
  },
  bow: {
    front: '<path d="M70 52L50 38V66L70 52Z" fill="#E0566F"/><path d="M70 52L90 38V66L70 52Z" fill="#E0566F"/><circle cx="70" cy="52" r="6" fill="#C0304F"/>',
  },
  heart: { front: heart(128, 160, 8, '#FF5C8A') },
  hoodie: {
    front:
      '<path d="M22 132C15.3 78.7 40 43.3 96 26C78.7 48.7 66.7 72 60 96C50.7 106.7 42.7 124.7 36 150L22 132Z" fill="#6F8FE0"/><path d="M28 128C24 85.3333 44 54 88 34" stroke-width="5" stroke-linecap="round" stroke="#A9BCF2"/>' +
      '<path d="M20 160C49.3333 174.667 82 176.667 118 166L124 200H16L20 160Z" fill="#6F8FE0"/><path d="M70 172L72 200" stroke-width="3" stroke="#3F5FB8"/><circle cx="58" cy="182" r="2.5" fill="white"/><circle cx="86" cy="184" r="2.5" fill="white"/>' +
      '<path d="M20 160C49.3333 174.667 82 176.667 118 166" stroke-width="5" stroke-linecap="round" stroke="#A9BCF2"/>' +
      '<path d="M30 156C23.06 146.75 18.38 136 16.34 124.61C14.31 113.22 14.97 101.52 18.27 90.43C21.58 79.35 27.44 69.19 35.38 60.78C43.32 52.37 53.12 45.94 64 42" stroke-width="18" stroke-linecap="round" stroke="#6F8FE0"/>' +
      '<path d="M38 150C32.52 141.85 28.93 132.58 27.49 122.87C26.05 113.16 26.79 103.25 29.66 93.86C32.54 84.47 37.47 75.84 44.1 68.6C50.73 61.36 58.9 55.69 68 52" stroke-width="4" stroke-linecap="round" stroke="#A9BCF2"/>',
  },
  cape: { back: star(34, 52, 9, '#FBBF24') + star(174, 92, 8, '#FBBF24') + star(30, 172, 7, '#FDE68A'), front: '' },
  headphones: {
    front: `<path d="M30 112C30 69.3333 52 45.3333 96 40" stroke-width="6" stroke-linecap="round" stroke="${INK}"/><rect x="20" y="104" width="18" height="30" rx="8" fill="#7828E0"/>`,
  },
  sleepcap: {
    front: '<path d="M30 84C30 50.6667 48 32.6667 84 30C108 30 126.667 43.3333 140 70C120 58 105.333 53.3333 96 56L30 84Z" fill="#6D7BD8"/><path d="M28 86C42.6667 64.6671 66 54.6671 98 56" stroke-width="9" stroke-linecap="round" stroke="white"/><circle cx="141" cy="72" r="9" fill="white"/>',
  },
  coffee: {
    front:
      '<path d="M128 146H162L158 192H132L128 146Z" fill="white" stroke-width="2" stroke-linejoin="round" stroke="#C9CCD6"/><rect x="124" y="138" width="42" height="10" rx="4" fill="#8B5A3C"/><path d="M129 162H161L159.6 178H130.4L129 162Z" fill="#C08457"/><path d="M138 128C134.7 122.7 135 118 139 114M150 128C146.7 122.7 147 118 151 114" stroke-width="2.5" stroke-linecap="round" stroke="#B0B5C3"/>',
  },
};

export const LUNA_ACCESSORIES = Object.keys(ACCESSORY);

export function lunaXml({
  look: l = 'plain',
  items = [],
  color = 'pink',
  bg = 'none',
}: { look?: LunaLook; items?: string[]; color?: LunaColor; bg?: LunaBg }): string {
  const [c1, c2] = LUNA_COLORS[color] ?? LUNA_COLORS.pink;
  const v = look(l);
  const acc = items.map((i) => ACCESSORY[i]).filter(Boolean);
  const bgRect =
    bg !== 'none' && LUNA_BGS[bg]
      ? `<defs><linearGradient id="lb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${LUNA_BGS[bg][0]}"/><stop offset="1" stop-color="${LUNA_BGS[bg][1]}"/></linearGradient></defs><rect width="200" height="200" rx="36" fill="url(#lb)"/>` +
        (bg === 'night' ? star(34, 40, 5, '#FDE68A') + star(170, 30, 4, '#FDE68A') + star(176, 176, 5, '#FDE68A') : '')
      : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" fill="none">${bgRect}` +
    `<defs><linearGradient id="lg" x1="22" y1="30" x2="178" y2="183" gradientUnits="userSpaceOnUse"><stop stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>` +
    v.back +
    acc.map((a) => a!.back ?? '').join('') +
    `<path d="${BODY}" fill="url(#lg)"/>` +
    TIP +
    v.face +
    acc.map((a) => a!.front).join('') +
    v.front +
    `</svg>`
  );
}

/** Döngü evresinden Luna hali. */
export function lookForPhase(phase: string | null | undefined, mode?: string): LunaLook {
  if (mode === 'pregnancy') return 'pregnancy';
  switch (phase) {
    case 'menstrual':
    case 'period':
      return 'period';
    case 'follicular':
      return 'follicular';
    case 'ovulation':
    case 'fertile':
      return 'ovulation';
    case 'luteal':
      return 'luteal';
    default:
      return 'plain';
  }
}
