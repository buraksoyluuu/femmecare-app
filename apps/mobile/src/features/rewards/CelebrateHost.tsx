import { useEffect, useState } from 'react';

import { useCelebrate } from './celebrate';
import { StreakSheet } from './StreakSheet';

/** Sekme düzeninde bir kez bağlanır; kayıt ekranı kapanma animasyonu bitince kutlamayı açar. */
export function CelebrateHost() {
  const info = useCelebrate((s) => s.info);
  const clear = useCelebrate((s) => s.clear);
  const [shown, setShown] = useState<typeof info>(null);
  useEffect(() => {
    if (!info) return;
    const id = setTimeout(() => setShown(info), 450);
    return () => clearTimeout(id);
  }, [info]);
  if (!info || shown !== info) return null;
  return <StreakSheet streak={info.streak} newBadges={info.badges} onClose={clear} />;
}
