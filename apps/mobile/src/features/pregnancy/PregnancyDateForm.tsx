import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DateField } from '@/features/onboarding/DateField';
import { addDays, LIMITS, lmpFromMethod, pregnancyFromLmp, toISODate, type PregDateMethod } from '@/features/onboarding/model';
import { fonts, palette } from '@/theme/tokens';

/**
 * Madde 7: gebeliğe geçişte tarih yöntemi — Son adet tarihi / Doktorun verdiği doğum tarihi /
 * Ultrason tarihi + o günkü hafta / Tüp bebek transfer tarihi (3. veya 5. gün). Sonuç SAT olarak döner.
 */
export function PregnancyDateForm({ onChange, defaultLmp, periodStarts = [] }: { onChange: (lmpIso: string | null) => void; /** Son kaydedilen regl başlangıcı: "Son adet tarihi" bununla dolu gelir. */ defaultLmp?: string | null; /** Kayıtlı regl başlangıçları: hesaplanan SAT'tan sonra regl varsa uyarılır. */ periodStarts?: string[] }) {
  const { t, i18n } = useTranslation();
  const today = new Date();
  const [method, setMethod] = useState<PregDateMethod>('lmp');
  const initial = defaultLmp ? new Date(`${defaultLmp}T12:00:00`) : null;
  const [date, setDate] = useState<Date | null>(initial && initial <= today ? initial : null);
  const [weeks, setWeeks] = useState(12);
  const [days, setDays] = useState(0);
  const [embryo, setEmbryo] = useState<3 | 5>(5);

  const lmp =
    date == null
      ? null
      : method === 'ultrasound'
        ? lmpFromMethod({ method, date, weeks, days })
        : method === 'ivf'
          ? lmpFromMethod({ method, date, embryoDay: embryo })
          : lmpFromMethod({ method, date });
  const check = lmp ? pregnancyFromLmp(lmp, today) : null;
  const valid = check?.ok ? check : null;

  useEffect(() => {
    onChange(valid ? toISODate(valid.lmp) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valid?.lmp.getTime() ?? null]);

  const due = valid ? addDays(valid.lmp, 280) : null;
  const fmt = (d: Date) => d.toLocaleDateString(i18n.language === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <View style={s.wrap}>
      <View style={s.chips}>
        {(['lmp', 'edd', 'ultrasound', 'ivf'] as PregDateMethod[]).map((m) => (
          <Pressable
            key={m}
            accessibilityRole="radio"
            accessibilityState={{ selected: method === m }}
            onPress={() => {
              setMethod(m);
              setDate(m === 'lmp' && initial && initial <= today ? initial : null);
            }}
            style={[s.chip, method === m && s.chipOn]}
          >
            <Text style={[s.chipText, method === m && s.chipTextOn]}>{t(`pregDate.method.${m}`)}</Text>
          </Pressable>
        ))}
      </View>
      <DateField
        value={date}
        maximumDate={method === 'edd' ? addDays(today, LIMITS.eddMaxWeeksAhead * 7) : today}
        minimumDate={method === 'edd' ? today : addDays(today, -LIMITS.lmpMaxWeeksBack * 7)}
        placeholder={t(`pregDate.dateLabel.${method}`)}
        onChange={setDate}
        compact
      />
      {method === 'ultrasound' && (
        <View style={s.row}>
          <Stepper label={t('pregDate.weeks')} value={weeks} min={4} max={42} onChange={setWeeks} />
          <Stepper label={t('pregDate.days')} value={days} min={0} max={6} onChange={setDays} />
        </View>
      )}
      {method === 'ivf' && (
        <View style={s.chips}>
          {([3, 5] as const).map((d) => (
            <Pressable key={d} accessibilityRole="radio" accessibilityState={{ selected: embryo === d }} onPress={() => setEmbryo(d)} style={[s.chip, embryo === d && s.chipOn]}>
              <Text style={[s.chipText, embryo === d && s.chipTextOn]}>{t('pregDate.embryo', { n: d })}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {valid && due && (
        <Text style={s.result}>
          {t('pregDate.result', { w: valid.weeks, d: valid.days, due: fmt(due) })}
        </Text>
      )}
      {valid && laterPeriod(periodStarts, toISODate(valid.lmp)) && (
        <Text style={s.err}>{t('pregDate.conflict', { date: fmt(new Date(`${laterPeriod(periodStarts, toISODate(valid.lmp))}T12:00:00`)) })}</Text>
      )}
      {check && !check.ok && <Text style={s.err}>{t(`pregDate.err.${check.reason}`)}</Text>}
    </View>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <View style={s.stepper}>
      <Text style={s.stepLabel}>{label}</Text>
      <View style={s.stepRow}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${label} −`} onPress={() => onChange(Math.max(min, value - 1))} style={s.stepBtn}>
          <Text style={s.stepBtnText}>−</Text>
        </Pressable>
        <Text style={s.stepVal}>{value}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`${label} +`} onPress={() => onChange(Math.min(max, value + 1))} style={s.stepBtn}>
          <Text style={s.stepBtnText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 10, alignSelf: 'stretch' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 12, minHeight: 36, borderRadius: 18, justifyContent: 'center', backgroundColor: palette.violet50 },
  chipOn: { backgroundColor: palette.violet600 },
  chipText: { fontFamily: fonts.bold, fontSize: 13, color: palette.violet600 },
  chipTextOn: { color: palette.white },
  row: { flexDirection: 'row', gap: 10 },
  stepper: { flex: 1, gap: 4 },
  stepLabel: { fontFamily: fonts.bold, fontSize: 13, color: palette.ink700 },
  stepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: palette.white, borderRadius: 14, padding: 4 },
  stepBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: palette.violet50, alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { fontFamily: fonts.extrabold, fontSize: 20, color: palette.violet600 },
  stepVal: { fontFamily: fonts.extrabold, fontSize: 17, color: palette.ink800 },
  result: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink800, lineHeight: 20 },
  err: { fontFamily: fonts.semibold, fontSize: 13, color: '#C0392B' },
});

/** Hesaplanan son adet tarihinden 10+ gün sonra kayıtlı bir regl başlangıcı: tarih ile kayıt çelişiyor. */
export function laterPeriod(starts: string[], lmpIso: string): string | null {
  const limit = new Date(`${lmpIso}T12:00:00`);
  limit.setDate(limit.getDate() + 10);
  const lim = toISODate(limit);
  return [...starts].sort().reverse().find((s) => s > lim) ?? null;
}
