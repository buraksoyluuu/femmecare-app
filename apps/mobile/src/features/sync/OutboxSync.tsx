import NetInfo from '@react-native-community/netinfo';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { currentUserId, pushLog, qk } from '@/features/cycle/api';

import { isNetworkError, useOutbox } from './outbox';

/** T14: bağlantı geri gelince / uygulama öne gelince kuyruğu sırayla gönderir. */
export async function flushOutbox(): Promise<{ sent: string[]; failed: string[] }> {
  const { logs, remove } = useOutbox.getState();
  const sent: string[] = [];
  const failed: string[] = [];
  const uid = await currentUserId();
  if (!uid) return { sent, failed };
  for (const item of Object.values(logs).sort((a, b) => a.queuedAt - b.queuedAt)) {
    // Başka bir oturuma ait kayıt (çıkış yapılmış) yeni kullanıcıya yazılmaz.
    if (item.userId !== uid) {
      remove(item.date, item.queuedAt);
      failed.push(item.date);
      continue;
    }
    try {
      await pushLog(item);
      remove(item.date, item.queuedAt);
      sent.push(item.date);
    } catch (e) {
      if (isNetworkError(e)) break; // hâlâ çevrimdışı; sonra tekrar dene
      // Sunucu reddetti (ör. doğrulama): kaydı sonsuza dek tutma, düşür.
      remove(item.date, item.queuedAt);
      failed.push(item.date);
    }
  }
  return { sent, failed };
}

export function OutboxSync() {
  const qc = useQueryClient();
  const running = useRef(false);

  useEffect(() => {
    const run = async () => {
      if (running.current || !Object.keys(useOutbox.getState().logs).length) return;
      running.current = true;
      try {
        const { sent } = await flushOutbox();
        if (sent.length) {
          qc.invalidateQueries({ queryKey: ['logs'] });
          sent.forEach((d) => qc.invalidateQueries({ queryKey: qk.log(d) }));
        }
      } finally {
        running.current = false;
      }
    };
    const unNet = NetInfo.addEventListener((s) => {
      if (s.isConnected && s.isInternetReachable !== false) void run();
    });
    const app = AppState.addEventListener('change', (st) => st === 'active' && void run());
    void run();
    return () => {
      unNet();
      app.remove();
    };
  }, [qc]);

  return null;
}
