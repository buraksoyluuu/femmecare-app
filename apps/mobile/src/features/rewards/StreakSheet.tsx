import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/fc/Button';
import { fonts, palette } from '@/theme/tokens';

import { nextStreakGoal, STREAK_GOALS, WARDROBE } from './api';

/**
 * LW2 kayıt sonrası seri ilerlemesi + M4 yeni aksesuar açıldı.
 * newBadges içinde streak_3/streak_7 varsa kutlama; yoksa sıradaki hedefe ilerleme.
 */
export function StreakSheet({ streak, newBadges, onClose }: { streak: number | null; newBadges: string[]; onClose: () => void }) {
  const { t } = useTranslation();
  if (streak == null) return null;
  const unlocked = STREAK_GOALS.filter((g) => newBadges.includes(`streak_${g.days}`)).map((g) => WARDROBE.find((w) => w.id === g.item)!);
  const goal = nextStreakGoal(streak);
  const target = goal?.days ?? streak;
  const dots = Array.from({ length: Math.max(target, 1) }, (_, i) => i < streak);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={t('common.close')} />
      <View style={styles.sheet}>
        {unlocked.length > 0 ? (
          <>
            <Text style={styles.big}>🎉 {unlocked.map((u) => u.emoji).join(' ')} 🎉</Text>
            <Text style={styles.title}>{t('rewards.streakSheet.unlockedTitle', { n: streak })}</Text>
            <Text style={styles.body}>{t('rewards.streakSheet.unlockedBody', { item: unlocked.map((u) => t(`avatar.items.${u.id}`)).join(', ') })}</Text>
          </>
        ) : (
          <>
            <Text style={styles.title}>✓ {t('rewards.streakSheet.saved')}</Text>
            {goal && (
              <Text style={styles.body}>
                {t('rewards.streakSheet.next', { count: goal.days - streak, item: t(`avatar.items.${goal.item}`), emoji: WARDROBE.find((w) => w.id === goal.item)?.emoji ?? '' })}
              </Text>
            )}
          </>
        )}
        <View style={styles.dots} accessibilityLabel={t('rewards.streakSheet.progress', { n: streak, total: target })}>
          {dots.map((on, i) => (
            <View key={i} style={[styles.dot, on && styles.dotOn]}>
              <Text style={[styles.dotText, on && styles.dotTextOn]}>{on ? '✓' : i + 1}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.note}>{t('rewards.streakSheet.rule')}</Text>
        <View style={styles.row}>
          <Button
            style={{ flex: 1 }}
            kind="light"
            label={unlocked.length ? t('rewards.streakSheet.wear') : t('rewards.streakSheet.wardrobe')}
            onPress={() => {
              onClose();
              router.push('/avatar');
            }}
          />
          <Button style={{ flex: 1 }} label={t('common.done')} onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { marginTop: 'auto', backgroundColor: palette.white, padding: 22, gap: 12, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 36 },
  big: { fontSize: 34, textAlign: 'center' },
  title: { fontFamily: fonts.extrabold, fontSize: 17, color: palette.ink800, textAlign: 'center' },
  body: { fontFamily: fonts.medium, fontSize: 14.5, lineHeight: 21, color: palette.ink600, textAlign: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, flexWrap: 'wrap' },
  dot: { width: 34, height: 34, borderRadius: 17, backgroundColor: palette.ink100, alignItems: 'center', justifyContent: 'center' },
  dotOn: { backgroundColor: palette.rose500 },
  dotText: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.ink500 },
  dotTextOn: { color: palette.white },
  note: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 10 },
});
