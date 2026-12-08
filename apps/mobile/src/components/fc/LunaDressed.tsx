import { useMyLuna } from '@/features/rewards/useLunaLook';

import { Luna, type LunaLook } from './Luna';

/** Luna + dolaptan giydirilmiş öğeler, kullanıcının seçtiği renk (ve istenirse arka plan). */
export function LunaDressed({
  items,
  size = 120,
  look = 'plain',
  withBackdrop = false,
}: {
  items: string[];
  size?: number;
  look?: LunaLook;
  bg?: string;
  withBackdrop?: boolean;
}) {
  const style = useMyLuna();
  return <Luna size={size} look={look} items={items} color={style.color} backdrop={withBackdrop ? style.bg : 'none'} />;
}
