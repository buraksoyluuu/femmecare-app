import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

type Measurable = { measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void };

import { useTour, type TourStep } from './store';

/** Tur hedefi: konumunu ölçüp tura bildirir (görünümü değiştirmez). */
export function TourTarget({ id, children, style }: { id: TourStep; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const ref = useRef<Measurable | null>(null);
  const setRect = useTour((s) => s.setRect);
  const register = useTour((s) => s.register);
  const measure = useCallback(() => {
    ref.current?.measureInWindow((x, y, w, h) => {
      if (w > 0 && h > 0) setRect(id, { x, y, w, h });
    });
  }, [id, setRect]);
  useEffect(() => register(id, measure), [id, measure, register]);
  return (
    <View ref={ref as never} collapsable={false} onLayout={measure} style={style}>
      {children}
    </View>
  );
}
