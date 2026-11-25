import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';

import { useToolList } from '@/features/tools/api';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';

import { usePeriods, useProfile } from '@/features/cycle/api';
import type { Mode } from '@/features/onboarding/model';
import { useAuth } from '@/providers/AuthProvider';

import { planNotifications } from './plan';

const CATEGORY = 'femmecare-discreet';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/** Profil ve regl verisi değiştikçe yerel bildirimleri yeniden planlar. */
export function NotificationSync() {
  const { session } = useAuth();
  if (!session) return null;
  return <Sync />;
}

function Sync() {
  const { t } = useTranslation();
  const profile = useProfile();
  const p = profile.data;
  const periods = usePeriods(p?.avg_period_length ?? 5);
  const appts = useToolList('appointments', { ascending: true });

  // Bildirime dokununca ilgili ekran (NT10 deeplink).
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const link = r.notification.request.content.data?.deeplink;
      if (typeof link === 'string') router.push(link as never);
    });
    return () => sub.remove();
  }, []);

  const signature = JSON.stringify([p?.notif_enabled, p?.notif_slot, p?.notif_lead_days, p?.mode, p?.pregnancy_lmp, p?.avg_cycle_length, p?.regularity, periods.data, appts.data?.map((a) => [a.id, a.starts_at, a.title, a.remind_min]), t('notif.lockPlaceholder')]);

  useEffect(() => {
    if (!p || !periods.data) return;
    let cancelled = false;
    (async () => {
      const plan = planNotifications({
        enabled: p.notif_enabled,
        mode: p.mode as Mode,
        slot: p.notif_slot,
        leadDays: p.notif_lead_days,
        periods: periods.data,
        settings: { cycleLength: p.avg_cycle_length ?? 28, periodLength: p.avg_period_length ?? 5, regularity: p.regularity ?? 'unsure' },
        pregnancyLmp: p.pregnancy_lmp,
        now: new Date(),
        appointments: appts.data ?? [],
      });
      if (Platform.OS === 'ios') {
        // Kilit ekranında önizleme gizliyse sağlık bilgisi yerine nötr metin görünür.
        await Notifications.setNotificationCategoryAsync(CATEGORY, [], { previewPlaceholder: t('notif.lockPlaceholder') }).catch(() => {});
      }
      await Notifications.cancelAllScheduledNotificationsAsync();
      if (cancelled) return;
      for (const n of plan) {
        await Notifications.scheduleNotificationAsync({
          identifier: n.id,
          content: {
            title: t(`notif.${n.key}.title`, n.params ?? {}),
            body: t(`notif.${n.key}.body`, n.params ?? {}),
            data: { deeplink: n.deeplink },
            categoryIdentifier: CATEGORY,
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at },
        });
      }
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  return null;
}
