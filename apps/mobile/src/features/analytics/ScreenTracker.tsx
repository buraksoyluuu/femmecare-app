import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSegments } from 'expo-router';
import { useEffect } from 'react';

import { crashLog, screenName, setAnalyticsEnabled, trackScreen } from './index';

export const ANALYTICS_OFF_KEY = 'fc.analytics.off';

/** Ekran görüntülemelerini (yalnızca rota şablonu) kaydeder; kullanıcı kapattıysa toplama kapalı başlar. */
export function ScreenTracker() {
  const segments = useSegments() as string[];
  useEffect(() => {
    AsyncStorage.getItem(ANALYTICS_OFF_KEY)
      .then((v) => setAnalyticsEnabled(v !== '1'))
      .catch(() => undefined);
  }, []);
  const name = screenName(segments);
  useEffect(() => {
    trackScreen(name);
    crashLog(`screen ${name}`);
  }, [name]);
  return null;
}
