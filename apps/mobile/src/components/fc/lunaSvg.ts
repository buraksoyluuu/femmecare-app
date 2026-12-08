/**
 * Luna maskotu (Figma FC/Luna 151:2082 ve M2 "Luna'nın halleri") — vektör çizim, SVG metni olarak üretilir.
 * Saf fonksiyon: hem uygulamada (SvgXml) hem testte/önizlemede aynı çıktı kullanılır.
 * viewBox 0 0 200 200. Gövde = iki dairenin farkı (hilal); yüz kalın kısımda.
 */

export type LunaLook = 'plain' | 'period' | 'follicular' | 'ovulation' | 'luteal' | 'pregnancy' | 'pro';
export type LunaColor = 'pink' | 'lilac' | 'peach' | 'mint';
export type LunaBg = 'none' | 'rose' | 'lavender' | 'mint' | 'sunset' | 'night';

export const LUNA_COLORS: Record<LunaColor, [string, string]> = {
  pink: ['#F08AA3', '#D9537A'],
  lilac: ['#C3A6F5', '#8B5CF6'],
  peach: ['#FBB394', '#EB7A5A'],
  mint: ['#93E0C2', '#45B48A'],
};

export const LUNA_BGS: Record<Exclude<LunaBg, 'none'>, [string, string]> = {
  rose: ['#FDE9EC', '#F8D3DC'],
  lavender: ['#EEE4FA', '#DCCBF7'],
  mint: ['#E3F6EE', '#CBEEDD'],
  sunset: ['#FFE8CC', '#F9C9A8'],
  night: ['#3B2A7A', '#1E1747'],
};

const BODY = 'M91.1 38.2 A74 74 0 1 0 169.1 123.5 A60 60 0 0 1 91.1 38.2 Z';
const INK = '#2B2340';
const TIP = '<path d="M91 40 C86 30 90 20 98 14 C100 24 98 34 91 40 Z" fill="#7C3AED"/>';

const eyesOpen = (sparkle = true) =>
  `<circle cx="64" cy="120" r="5.5" fill="${INK}"/><circle cx="92" cy="126" r="5.5" fill="${INK}"/>` +
  (sparkle ? '<circle cx="66" cy="118" r="1.8" fill="#fff"/><circle cx="94" cy="124" r="1.8" fill="#fff"/>' : '');
const eyesClosed = `<path d="M58 121 Q64 126 70 121" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M86 127 Q92 132 98 127" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
const eyesHappy = `<path d="M58 123 Q64 116 70 123" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M86 129 Q92 122 98 129" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
const eyesSleepy = `<path d="M58 121 L70 121" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M86 127 L98 127" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
const smile = `<path d="M71 138 Q78 145 86 140" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
const smallMouth = `<path d="M74 139 Q78 142 83 140" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
const blush = '<ellipse cx="51" cy="134" rx="8" ry="5" fill="#FF8FB1" opacity="0.7"/><ellipse cx="103" cy="142" rx="8" ry="5" fill="#FF8FB1" opacity="0.7"/>';

const star = (x: number, y: number, s: number, c: string) =>
  `<path d="M${x} ${y - s} Q${x + s * 0.18} ${y - s * 0.18} ${x + s} ${y} Q${x + s * 0.18} ${y + s * 0.18} ${x} ${y + s} Q${x - s * 0.18} ${y + s * 0.18} ${x - s} ${y} Q${x - s * 0.18} ${y - s * 0.18} ${x} ${y - s} Z" fill="${c}"/>`;
const heart = (x: number, y: number, s: number, c: string) =>
  `<path d="M${x} ${y + s * 0.9} C${x - s * 1.4} ${y - s * 0.1} ${x - s * 0.6} ${y - s * 1.1} ${x} ${y - s * 0.3} C${x + s * 0.6} ${y - s * 1.1} ${x + s * 1.4} ${y - s * 0.1} ${x} ${y + s * 0.9} Z" fill="${c}"/>`;

/** Faza göre hal: yüz + küçük sahne öğesi (Figma M2). */
function look(l: LunaLook): { face: string; front: string; back: string } {
  switch (l) {
    case 'period':
      return {
        face: eyesClosed + smallMouth + blush,
        back: '<text x="132" y="96" font-size="22" font-weight="700" fill="#7C6CF0" font-family="Arial">z</text><text x="146" y="80" font-size="16" font-weight="700" fill="#7C6CF0" font-family="Arial">z</text>',
        // sıcak su torbası
        front: '<rect x="58" y="150" width="34" height="30" rx="9" fill="#E0465F"/><rect x="69" y="144" width="12" height="9" rx="3" fill="#B8344B"/><path d="M64 162 H86 M64 170 H86" stroke="#F58A9C" stroke-width="2.4" stroke-linecap="round"/>',
      };
    case 'follicular':
      return { face: eyesOpen() + smile + blush, back: '', front: star(40, 62, 9, '#FBBF24') + star(150, 52, 7, '#FBBF24') + star(168, 150, 6, '#F59E0B') };
    case 'ovulation':
      return {
        face: eyesHappy + smile + blush,
        back: '<circle cx="78" cy="124" r="70" fill="#C4B5FD" opacity="0.28"/><circle cx="70" cy="132" r="52" fill="#C4B5FD" opacity="0.25"/>',
        front: heart(150, 150, 9, '#A78BFA'),
      };
    case 'luteal':
      return {
        face: eyesSleepy + smallMouth + blush,
        back: '',
        // çay fincanı
        front: '<path d="M60 152 H98 V164 Q98 180 79 180 Q60 180 60 164 Z" fill="#fff" stroke="#CFC8D8" stroke-width="2"/><path d="M98 157 Q108 157 108 165 Q108 172 98 171" stroke="#CFC8D8" stroke-width="3" fill="none"/><path d="M72 146 Q70 140 74 136 M84 146 Q82 140 86 136" stroke="#CFC8D8" stroke-width="2" fill="none" stroke-linecap="round"/>',
      };
    case 'pregnancy':
      return { face: eyesHappy + smallMouth + blush, back: '', front: star(150, 158, 13, '#FBBF24') };
    case 'pro':
      return { face: eyesOpen() + smile + blush, back: '', front: star(150, 150, 8, '#A78BFA') + star(44, 64, 6, '#A78BFA') };
    default:
      return { face: eyesOpen() + smile + blush, back: '', front: '' };
  }
}

/** Dolap aksesuarları (Figma M3). Kimlikler rewards WARDROBE ile aynı. */
const ACCESSORY: Record<string, { back?: string; front: string }> = {
  scarf: {
    front:
      '<path d="M36 146 Q90 176 150 150 L154 162 Q92 190 34 158 Z" fill="#7C3AED"/><path d="M112 160 L118 196 L104 194 L100 164 Z" fill="#6D28D9"/>',
  },
  glasses: {
    front: `<circle cx="64" cy="120" r="11" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="92" cy="126" r="11" fill="none" stroke="${INK}" stroke-width="3"/><path d="M75 122 L81 124" stroke="${INK}" stroke-width="3"/>`,
  },
  crown: {
    front: ['#F472B6', '#FBBF24', '#A78BFA', '#60A5FA', '#F472B6', '#34D399']
      .map((c, i) => {
        const a = (228 + i * 11) * (Math.PI / 180);
        return `<circle cx="${(96 + 74 * Math.cos(a)).toFixed(1)}" cy="${(112 + 74 * Math.sin(a)).toFixed(1)}" r="7.5" fill="${c}" stroke="#fff" stroke-width="2"/>`;
      })
      .join(''),
  },
  bow: {
    front: '<path d="M104 30 L88 20 Q84 30 88 40 Z" fill="#E0465F"/><path d="M104 30 L120 20 Q124 30 120 40 Z" fill="#E0465F"/><circle cx="104" cy="30" r="5" fill="#B8344B"/>',
  },
  heart: { front: heart(128, 160, 8, '#FF5C8A') },
  hoodie: {
    front: '<path d="M30 140 Q96 196 160 140 L164 152 Q96 214 26 152 Z" fill="#60A5FA"/><path d="M84 168 L80 186 M102 168 L104 186" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
  },
  cape: { back: star(34, 52, 9, '#FBBF24') + star(174, 92, 8, '#FBBF24') + star(30, 172, 7, '#FDE68A'), front: '' },
  headphones: {
    front: `<path d="M30 112 Q30 46 96 40" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="20" y="104" width="18" height="30" rx="8" fill="#A78BFA" stroke="${INK}" stroke-width="2"/>`,
  },
  sleepcap: {
    front: '<path d="M40 74 Q70 26 124 34 Q96 52 92 74 Q66 64 40 74 Z" fill="#6366F1"/><circle cx="128" cy="36" r="8" fill="#fff"/><path d="M38 74 Q66 62 94 76" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>',
  },
  coffee: {
    front: '<path d="M126 150 H156 L152 184 H130 Z" fill="#fff" stroke="#CFC8D8" stroke-width="2"/><rect x="124" y="144" width="34" height="8" rx="3" fill="#8B5A3C"/><rect x="128" y="160" width="26" height="10" fill="#C08457"/>',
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
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${bgRect}` +
    `<defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>` +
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
