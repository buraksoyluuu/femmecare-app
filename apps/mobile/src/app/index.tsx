import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { resumeRoute } from '@/features/onboarding/flow';
import { isOnboarded } from '@/features/onboarding/service';
import { useOnboarding } from '@/features/onboarding/store';
import { useAuth } from '@/providers/AuthProvider';
import { palette } from '@/theme/tokens';

/**
 * Açılış yönlendirmesi (OB-AKIŞ "Sonraki açılışlar"):
 * onboarding tamamsa moda göre ana ekran; değilse taslak varsa kaldığı adım, yoksa OB0.
 */
export default function Gate() {
  const { session, loading } = useAuth();
  const lastStep = useOnboarding((s) => s.lastStep);
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => {
    if (loading || !session) return;
    let alive = true;
    isOnboarded()
      .then((done) => alive && setTarget(done ? '/today' : resumeRoute(lastStep)))
      .catch(() => alive && setTarget(resumeRoute(lastStep)));
    return () => {
      alive = false;
    };
  }, [loading, session, lastStep]);

  if (!target) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={palette.violet600} />
      </View>
    );
  }
  return <Redirect href={target as never} />;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.sand },
});
