import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/fc/Button';
import { useToolMutations } from '@/features/tools/api';
import { DURATIONS, PERI_ICON, TRIGGER_EMOJI, TRIGGERS } from '@/features/tools/peri';
import { fonts, palette } from '@/theme/tokens';

/** PM2 + madde 4: kayda isteğe bağlı detay (şiddet, süre, tetikleyici); düzenleme ve silme. */
export function HotFlashDetailSheet({
  eventId,
  at,
  onClose,
  kind = 'hot_flash',
  initial,
  onDelete,
}: {
  eventId: string | null;
  at: string | null;
  onClose: () => void;
  kind?: string;
  initial?: { intensity: number; tags: string[] };
  onDelete?: () => void | Promise<void>;
}) {
  const { t, i18n } = useTranslation();
  const { update } = useToolMutations('peri_events');
  // Üst bileşen her kayıt için key={eventId} ile yeniden kurar; başlangıç değerleri buradan.
  const [intensity, setIntensity] = useState(initial?.intensity ?? 2);
  const [dur, setDur] = useState<keyof typeof DURATIONS | null>(null);
  const [tags, setTags] = useState<string[]>(initial?.tags ?? []);
  const close = () => {
    setIntensity(2); setDur(null); setTags([]); onClose();
  };
  const save = async () => {
    if (!eventId) return;
    await update.mutateAsync({ id: eventId, intensity, duration_sec: dur ? DURATIONS[dur] : null, trigger_tag: tags.length ? tags.slice(0, 6).join(',') : null });
    close();
  };
  const time = at ? new Date(at).toLocaleTimeString(i18n.language === 'tr' ? 'tr-TR' : 'en-GB', { hour: '2-digit', minute: '2-digit' }) : '';

  return (
    <Modal visible={!!eventId} transparent animationType="slide" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel={t('common.close')} />
      <View style={styles.sheet}>
        <View style={styles.banner}>
          <Text style={{ fontSize: 20 }}>{PERI_ICON[kind] ?? '🔥'}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{t('tools.peri.quick.saved', { time })}</Text>
            <Text style={styles.sub}>{t('tools.peri.quick.optional')}</Text>
          </View>
        </View>
        <Text style={styles.label}>{t('tools.peri.intensity')}</Text>
        <View style={styles.row}>
          {[1, 2, 3].map((l) => (
            <Chip key={l} on={intensity === l} label={t(`log.severity.l${l}`)} onPress={() => setIntensity(l)} />
          ))}
        </View>
        <Text style={styles.label}>{t('tools.peri.quick.duration')}</Text>
        <View style={styles.row}>
          {(Object.keys(DURATIONS) as (keyof typeof DURATIONS)[]).map((d) => (
            <Chip key={d} on={dur === d} label={t(`tools.peri.quick.dur.${d}`)} onPress={() => setDur(dur === d ? null : d)} />
          ))}
        </View>
        <Text style={styles.label}>{t('tools.peri.quick.triggers')}</Text>
        <View style={styles.row}>
          {TRIGGERS.map((g) => (
            <Chip key={g} on={tags.includes(g)} label={`${TRIGGER_EMOJI[g] ?? ''} ${t(`tools.peri.triggers.${g}`)}`} onPress={() => setTags(tags.includes(g) ? tags.filter((x) => x !== g) : [...tags, g])} />
          ))}
        </View>
        <Button label={t('common.save')} onPress={save} loading={update.isPending} />
        {onDelete ? (
          <Button kind="danger" label={t('periHome.delete')} onPress={() => void onDelete()} />
        ) : (
          <Button kind="ghost" label={t('tools.peri.quick.skip')} onPress={close} />
        )}
      </View>
    </Modal>
  );
}

/** PM4: sabah uyku kontrolü — 3 dokunuşta. */
export function MorningCheck({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const { insert } = useToolMutations('peri_events');
  const [sweat, setSweat] = useState<1 | 2 | 3 | null>(null);
  const [wake, setWake] = useState<number | null>(null);
  const [quality, setQuality] = useState<number | null>(null);
  const ready = sweat != null && wake != null && quality != null;
  const save = async () => {
    if (!ready) return;
    await insert.mutateAsync({ kind: 'sleep_check', at: new Date().toISOString(), intensity: sweat, wakeups: wake, quality });
    if (sweat >= 2) await insert.mutateAsync({ kind: 'night_sweat', at: new Date().toISOString(), intensity: sweat });
    onDone();
  };
  return (
    <View style={styles.card}>
      {/* Saate göre selamlama: kart gün içinde de açılabildiği için akşam "Günaydın" denmez. */}
      <Text style={styles.title}>{sleepGreeting(new Date().getHours(), t)}</Text>
      <Text style={styles.sub}>{t('tools.peri.morning.sub')}</Text>
      <Text style={styles.label}>{t('tools.peri.nightSweat')}</Text>
      <View style={styles.row}>
        {([1, 2, 3] as const).map((v) => (
          <Chip key={v} on={sweat === v} label={t(`tools.peri.morning.sweat${v}`)} onPress={() => setSweat(v)} />
        ))}
      </View>
      <Text style={styles.label}>{t('tools.peri.morning.wakeups')}</Text>
      <View style={styles.row}>
        {[0, 1, 2, 3].map((v) => (
          <Chip key={v} on={wake === v} label={v === 3 ? '3+' : String(v)} onPress={() => setWake(v)} />
        ))}
      </View>
      <Text style={styles.label}>{t('tools.peri.morning.quality')}</Text>
      <View style={styles.row}>
        {['😫', '😕', '😐', '🙂', '😴'].map((e, i) => (
          <Pressable key={e} accessibilityRole="radio" accessibilityLabel={t(`tools.peri.morning.q${i + 1}`)} accessibilityState={{ selected: quality === i + 1 }} aria-selected={quality === i + 1} onPress={() => setQuality(i + 1)} style={styles.faceCol}>
            <View style={[styles.face, quality === i + 1 && styles.faceOn]}>
              <Text style={{ fontSize: 22 }}>{e}</Text>
            </View>
            <Text style={[styles.faceLabel, quality === i + 1 && { color: palette.violet600 }]} numberOfLines={2}>{t(`tools.peri.morning.q${i + 1}`)}</Text>
          </Pressable>
        ))}
      </View>
      <Button label={t('common.save')} disabled={!ready} loading={insert.isPending} onPress={save} />
      {!ready && (
        <Text style={styles.sub} accessibilityLiveRegion="polite">
          {t('tools.peri.morning.missing', {
            items: [sweat == null && t('tools.peri.nightSweat'), wake == null && t('tools.peri.morning.wakeupsShort'), quality == null && t('tools.peri.morning.quality')]
              .filter(Boolean)
              .join(', '),
          })}
        </Text>
      )}
    </View>
  );
}

function Chip({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on} onPress={onPress} style={[styles.chip, on && styles.chipOn]}>
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  faceCol: { flex: 1, alignItems: 'center', gap: 4 },
  faceLabel: { fontFamily: fonts.semibold, fontSize: 13.5, color: palette.ink700, textAlign: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: palette.white, padding: 20, gap: 10, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingBottom: 34 },
  card: { backgroundColor: palette.white, borderRadius: 18, padding: 14, gap: 8 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFF1E3', borderRadius: 16, padding: 13 },
  title: { fontFamily: fonts.extrabold, fontSize: 15.5, color: '#B4500E' },
  sub: { fontFamily: fonts.medium, fontSize: 14, color: palette.ink700, marginTop: 2 },
  label: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.ink800, marginTop: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, height: 36, justifyContent: 'center', borderRadius: 18, backgroundColor: '#EEF0F4' },
  chipOn: { backgroundColor: '#E1566E' },
  chipText: { fontFamily: fonts.semibold, fontSize: 15, color: palette.ink700 },
  chipTextOn: { color: palette.white },
  face: { width: 44, height: 44, borderRadius: 22, backgroundColor: palette.ink50, alignItems: 'center', justifyContent: 'center' },
  faceOn: { backgroundColor: palette.rose100, borderWidth: 2, borderColor: palette.rose500 },
});

/** Saate göre uyku kartı başlığı: 05–12 sabah, 12–24 "dün gece", 00–05 "bu gece" (henüz bitmedi). */
export function sleepGreeting(h: number, t: (k: string) => string) {
  if (h >= 5 && h < 12) return `☀️ ${t('tools.peri.morning.title')}`;
  if (h < 5) return `🌙 ${t('tools.peri.morning.titleNight')}`;
  return `🌙 ${t('tools.peri.morning.titleLater')}`;
}
