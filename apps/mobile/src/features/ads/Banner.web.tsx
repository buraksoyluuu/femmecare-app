import { useEffect } from 'react';

export function Banner({ onFail }: { onFail: () => void }) {
  useEffect(() => onFail(), [onFail]);
  return null;
}
