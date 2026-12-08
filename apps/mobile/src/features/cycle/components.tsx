import { Feather } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, type ButtonKind } from '@/components/fc/Button';
import { CalendarDay, type DayType } from '@/components/fc/CalendarDay';
import { fonts, palette, radius, spacing } from '@/theme/tokens';

export const shadow = {
  shadowColor: '#1B1F32',
  shadowOpacity: 0.07,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
  elevation: 2,
};

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function MonthHeader({ title, subtitle, onPrev, onNext }: { title: string; subtitle?: string; onPrev: () => void; onNext: () => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.monthHeader}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('cal.prev')} onPress={onPrev} style={styles.arrow} testID="month-prev">
        <Feather name="chevron-left" size={16} color={palette.ink800} />
      </Pressable>
      <View style={styles.monthTitleWrap}>
        <Text style={styles.monthTitle} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? <Text style={styles.monthSub}>{subtitle}</Text> : null}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={t('cal.next')} onPress={onNext} style={styles.arrow} testID="month-next">
        <Feather name="chevron-right" size={16} color={palette.ink800} />
      </Pressable>
    </View>
  );
}

export function Weekdays() {
  const { t } = useTranslation();
  const days = t('cal.weekdays', { returnObjects: true }) as string[];
  return (
    <View style={styles.row}>
      {days.map((d) => (
        <Text key={d} style={styles.weekday}>
          {d}
        </Text>
      ))}
    </View>
  );
}

export type Cell = { date: string; day: number; type: DayType; hasLog: boolean; label: string };

export function MonthGrid({ weeks, onPress }: { weeks: Cell[][]; onPress: (c: Cell) => void }) {
  return (
    <View style={styles.grid}>
      {weeks.map((w, i) => (
        <View key={i} style={styles.row}>
          {w.map((c) => (
            <CalendarDay
              key={c.date}
              day={c.day}
              type={c.type}
              hasLog={c.hasLog}
              accessibilityLabel={c.label}
              onPress={c.type === 'muted' ? undefined : () => onPress(c)}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

export function LegendItem({ swatch, label }: { swatch: object; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.swatch, swatch]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

export function Legend({ edit }: { edit: boolean }) {
  const { t } = useTranslation();
  if (edit) {
    return (
      <View style={styles.legend}>
        <LegendItem swatch={{ backgroundColor: palette.red500, borderRadius: 6 }} label={t('cal.editLegend.on')} />
        <LegendItem swatch={{ borderWidth: 1.5, borderColor: palette.ink200, borderRadius: 6 }} label={t('cal.editLegend.off')} />
        <Text style={styles.legendText}>{t('cal.editLegend.disabled')}</Text>
      </View>
    );
  }
  return (
    <View style={styles.legend}>
      <LegendItem swatch={{ backgroundColor: palette.red500 }} label={t('cal.legend.period')} />
      <LegendItem swatch={{ borderWidth: 1.5, borderStyle: 'dashed', borderColor: palette.rose500 }} label={t('cal.legend.predicted')} />
      <LegendItem swatch={{ backgroundColor: '#FBEFF2' }} label={t('cal.legend.predictedRange')} />
      <LegendItem swatch={{ backgroundColor: palette.violet100 }} label={t('cal.legend.fertile')} />
      <LegendItem swatch={{ backgroundColor: palette.violet500 }} label={t('cal.legend.ovulation')} />
      <LegendItem swatch={{ backgroundColor: palette.white, borderWidth: 1.5, borderColor: palette.rose500 }} label={t('cal.legend.today')} />
      <LegendItem swatch={{ width: 5, height: 5, borderRadius: 3, backgroundColor: palette.rose500 }} label={t('cal.legend.log')} />
    </View>
  );
}

export function StatTile({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

/** "Son 4 Döngü Analizi" çubuk grafiği (T1). Ölçek 20–35 gün, değer dışındaysa genişler. */
export function CycleChart({ data }: { data: { label: string; days: number }[] }) {
  const { t } = useTranslation();
  const min = Math.min(20, ...data.map((d) => d.days - 2));
  const max = Math.max(35, ...data.map((d) => d.days + 2));
  const ticks = [max, Math.round(min + ((max - min) * 2) / 3), Math.round(min + (max - min) / 3), min];
  const H = 104;
  return (
    <View style={styles.chart} accessibilityRole="summary">
      <View style={styles.chartBody}>
        <View style={styles.axis}>
          {ticks.map((v) => (
            <Text key={v} style={styles.tick}>
              {v}
            </Text>
          ))}
        </View>
        <View style={[styles.plot, { height: H }]}>
          {data.map((d) => (
            <View key={d.label} style={styles.barCol} accessibilityLabel={`${d.label}: ${t('cal.chart.days', { n: d.days })}`}>
              <View style={[styles.bar, { height: ((d.days - min) / (max - min)) * H }]} />
            </View>
          ))}
        </View>
      </View>
      <View style={styles.barLabels}>
        {data.map((d) => (
          <Text key={d.label} style={styles.barLabel}>
            {d.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

/** Ortalanmış uyarı diyaloğu (T10, T11, T12). */
export function Dialog({
  visible,
  icon,
  iconBg,
  title,
  body,
  actions,
  children,
}: {
  visible: boolean;
  icon: string;
  iconBg: string;
  title: string;
  body: string;
  actions: { label: string; kind: ButtonKind; onPress: () => void }[];
  children?: ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={actions[actions.length - 1]?.onPress}>
      <View style={styles.scrim}>
        <View style={styles.dialog} accessibilityViewIsModal>
          <View style={[styles.dialogIcon, { backgroundColor: iconBg }]}>
            <Text style={styles.dialogIconText}>{icon}</Text>
          </View>
          <Text style={styles.dialogTitle} accessibilityRole="header">
            {title}
          </Text>
          {body ? <Text style={styles.dialogBody}>{body}</Text> : null}
          {children}
          <View style={styles.dialogActions}>
            {actions.map((a) => (
              <Button key={a.label} label={a.label} kind={a.kind} onPress={a.onPress} />
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: palette.white, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 14, gap: 10, ...shadow },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F6F7FA', alignItems: 'center', justifyContent: 'center' },
  monthTitleWrap: { alignItems: 'center', gap: 2 },
  monthTitle: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
  monthSub: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.rose700 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  weekday: { width: 44, textAlign: 'center', fontFamily: fonts.bold, fontSize: 12.5, color: '#62687C' },
  grid: { gap: 4 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 8, borderTopWidth: 1, borderTopColor: '#F0F1F5', paddingTop: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  swatch: { width: 12, height: 12, borderRadius: 4 },
  legendText: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.ink600 },
  stat: { flex: 1, backgroundColor: palette.white, borderRadius: 16, padding: 12, gap: 3, ...shadow },
  statValue: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
  statLabel: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.ink500 },
  chart: { gap: 8 },
  chartBody: { flexDirection: 'row', gap: 8 },
  axis: { justifyContent: 'space-between', height: 104 },
  tick: { fontFamily: fonts.medium, fontSize: 12.5, color: '#6B7286' },
  plot: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', borderWidth: 1, borderColor: '#D9DCE3' },
  barCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: '72%', backgroundColor: '#E36C82', borderRadius: 4 },
  barLabels: { flexDirection: 'row', justifyContent: 'space-around', marginLeft: 28 },
  barLabel: { flex: 1, textAlign: 'center', fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink600 },
  scrim: { flex: 1, backgroundColor: 'rgba(27,31,50,0.45)', alignItems: 'center', justifyContent: 'center', padding: 30 },
  dialog: { alignSelf: 'stretch', backgroundColor: palette.white, borderRadius: radius.lg, padding: 22, alignItems: 'center', gap: spacing.md },
  dialogIcon: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  dialogIconText: { fontSize: 24 },
  dialogTitle: { fontFamily: fonts.extrabold, fontSize: 16, color: palette.ink800, textAlign: 'center' },
  dialogBody: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 19, color: palette.ink600, textAlign: 'center' },
  dialogActions: { alignSelf: 'stretch', gap: spacing.sm },
});
