import { copyKey, variantFor } from './ab';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { track } from '@/features/analytics';

import { useToolList } from '@/features/tools/api';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';

import { useLog, useLogs, usePeriods, useProfile, useSavePeriods } from '@/features/cycle/api';
import { streak as streakOf } from '@/features/insights/model';
import { addDays } from '@/features/onboarding/model';
import { toISODate } from '@/features/onboarding/model';
import type { Mode } from '@/features/onboarding/model';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';

import { planNotifications } from './plan';
import { usePushRegistration } from './push';
import { usePeriReminders } from '@/features/tools/periReminders';

const CATEGORY = 'femmecare-discreet';
/** Aynı dokunuşun iki kez yönlendirmesini önler (listener + cold start). */
const HANDLED = new Set<string>();
const PERIOD_CATEGORY = 'femmecare-period-start';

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
  const { session } = useAuth();
  usePushRegistration(session?.user.id);
  const profile = useProfile();
  const p = profile.data;
  const periods = usePeriods(p?.avg_period_length ?? 5);
  const appts = useToolList('appointments', { ascending: true });
  const meds = useToolList('medications');
  const medRem = (meds.data ?? []).filter((m) => m.active && m.remind && m.time_of_day).slice(0, 4);
  const todayIso = toISODate(new Date());
  const todayLog = useLog(todayIso);
  const savePeriods = useSavePeriods();

  // Bildirime dokununca ilgili ekran (NT10 deeplink); NT4 "Başladı" eylemi regli bugünden işaretler.
  // Uygulama kapalıyken dokunulan bildirim de (cold start) oturum açılınca aynı ekrana yönlenir.
  useEffect(() => {
    const handle = (r: Notifications.NotificationResponse | null, coldStart = false) => {
      if (!r) return;
      const nid = r.notification.request.identifier + ':' + r.notification.date;
      if (HANDLED.has(nid)) return;
      HANDLED.add(nid);
      const action = r.actionIdentifier;
      const data = r.notification.request.content.data as { deeplink?: unknown; kind?: unknown; type?: unknown; variant?: unknown } | undefined;
      const variant = data?.variant === 'a' || data?.variant === 'b' ? data.variant : null;
      // B-16 açılma analitiği: yalnızca bildirim türü ve rota (sağlık içeriği yok); hata akışı etkilemez.
      const kind = typeof data?.kind === 'string' ? data.kind : typeof data?.type === 'string' ? data.type : 'unknown';
      void supabase
        .from('notification_opens' as never)
        .insert({ kind: action === 'period-started' || action === 'period-not-yet' ? `${kind}:${action}` : kind, deeplink: typeof data?.deeplink === 'string' ? data.deeplink.slice(0, 200) : null, source: typeof data?.kind === 'string' ? 'local' : 'remote', cold_start: coldStart, variant } as never)
        .then(() => undefined, () => undefined);
      track('notification_open', { kind: kind.slice(0, 40), source: typeof data?.kind === 'string' ? 'local' : 'remote' });
      if (action === 'period-started') {
        const d = toISODate(new Date());
        savePeriods.mutate({ from: d, to: d, periods: [{ start: d, end: d }] });
        return;
      }
      if (action === 'period-not-yet') return;
      const link = r.notification.request.content.data?.deeplink;
      if (typeof link === 'string' && link.startsWith('/')) setTimeout(() => router.push(link as never), 0);
    };
    Notifications.getLastNotificationResponseAsync()
      .then((r) => {
        handle(r, true);
        return Notifications.clearLastNotificationResponseAsync?.();
      })
      .catch(() => undefined);
    const sub = Notifications.addNotificationResponseReceivedListener((r) => handle(r));
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loggedToday = !!todayLog.data;
  const recent = useLogs(toISODate(addDays(new Date(), -14)), todayIso);
  const streakDays = streakOf(recent.data ?? [], new Date()) || streakOf(recent.data ?? [], addDays(new Date(), -1));
  const periRem = usePeriReminders();
  const signature = JSON.stringify([todayIso, streakDays, periRem.morning, periRem.evening, periRem.water, periRem.weekly, loggedToday, p?.notif_private, p?.notif_muted, p?.notif_enabled, p?.notif_slot, p?.notif_lead_days, p?.mode, p?.pregnancy_lmp, p?.avg_cycle_length, p?.regularity, periods.data, appts.data?.map((a) => [a.id, a.starts_at, a.title, a.remind_min]), medRem.map((m) => [m.id, m.time_of_day, m.name, m.dose]), t('notif.lockPlaceholder')]);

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
        muted: p.notif_muted ?? [],
        private: p.notif_private ?? false,
        loggedToday,
        streakDays,
        onboardedAt: p.onboarding_completed_at ?? null,
        periReminders: p.mode === 'perimenopause' ? { morning: periRem.morning, evening: periRem.evening, water: periRem.water, weekly: periRem.weekly } : undefined,
      });
      if (Platform.OS === 'ios') {
        // Kilit ekranında önizleme gizliyse sağlık bilgisi yerine nötr metin görünür.
        await Notifications.setNotificationCategoryAsync(CATEGORY, [], { previewPlaceholder: t('notif.lockPlaceholder') }).catch(() => {});
      }
      await Notifications.setNotificationCategoryAsync(PERIOD_CATEGORY, [
        { identifier: 'period-started', buttonTitle: t('notif.actions.started'), options: { opensAppToForeground: false } },
        { identifier: 'period-not-yet', buttonTitle: t('notif.actions.notYet'), options: { opensAppToForeground: false } },
      ]).catch(() => {});
      await Notifications.cancelAllScheduledNotificationsAsync();
      if (cancelled) return;
      // iOS en fazla 64 bekleyen yerel bildirim tutar; en yakın 60 tanesi planlanır (uygulama her açılışta yeniler).
      const planned: { notif_id: string; kind: string; variant: 'a' | 'b' | null; fire_at: string }[] = [];
      // Madde 8: ilaç/takviye hatırlatmaları (günlük, en çok 4) — iOS 64 sınırı için plan kısaltılır.
      for (const m of medRem) {
        const [hh, mm] = (m.time_of_day ?? '09:00').split(':').map(Number);
        await Notifications.scheduleNotificationAsync({
          identifier: `med-${m.id}`,
          content: {
            title: t('meds.notifTitle'),
            body: p.notif_private ? t('notif.lockPlaceholder') : t('meds.notifBody', { name: m.name, dose: m.dose ?? '' }).trim(),
            data: { deeplink: '/tools/medications', kind: 'medication' },
            categoryIdentifier: CATEGORY,
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: hh, minute: mm },
        });
      }
      for (const n of plan.slice(0, 60 - medRem.length)) {
        const variant = variantFor(session?.user.id, n.key);
        const ck = copyKey(n.key, variant);
        planned.push({ notif_id: n.id.slice(0, 80), kind: n.key, variant, fire_at: n.at.toISOString() });
        await Notifications.scheduleNotificationAsync({
          identifier: n.id,
          content: {
            // NT3 gizli mod: kilit ekranında sağlık bilgisi görünmez.
            title: n.private ? 'FemmeCare' : t(`${ck}.title`, n.params ?? {}),
            body: n.private ? t('notif.lockPlaceholder') : t(`${ck}.body`, n.params ?? {}),
            data: { deeplink: n.deeplink, kind: n.key, ...(variant ? { variant } : {}) },
            categoryIdentifier: n.category === 'periodStart' ? PERIOD_CATEGORY : CATEGORY,
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at },
        });
      }
      // B-19: açılma oranı paydası (yalnızca tür/varyant/zaman; içerik yok). Hata akışı etkilemez.
      if (session && planned.length) {
        void supabase
          .from('notification_plan' as never)
          .upsert(planned as never, { onConflict: 'user_id,notif_id,fire_at', ignoreDuplicates: true })
          .then(() => undefined, () => undefined);
      }
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  return null;
}
