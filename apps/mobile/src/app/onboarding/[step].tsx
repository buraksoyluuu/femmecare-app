import * as Notifications from 'expo-notifications';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/fc/Button';
import { Chip } from '@/components/fc/Chip';
import { DateField } from '@/features/onboarding/DateField';
import { isStepId, nextAfter, progressOf } from '@/features/onboarding/flow';
import {
  addDays,
  canContinue,
  canSkip,
  DEFAULTS,
  LIMITS,
  parseISODate,
  pregnancyFromEdd,
  pregnancyFromLmp,
  pregnancyFromWeeks,
  reactionFor,
  SYMPTOMS,
  toISODate,
  validateLastPeriod,
  validateName,
  type Mode,
  type NotifSlot,
  type PeriRange,
  type Regularity,
  type StepId,
} from '@/features/onboarding/model';
import { consentComplete, useOnboarding } from '@/features/onboarding/store';
import { OptionCard, StepScaffold, Stepper } from '@/features/onboarding/ui';
import { fonts, palette, radius, spacing } from '@/theme/tokens';

export default function OnboardingStep() {
  const { step } = useLocalSearchParams<{ step: string }>();
  if (!step || !isStepId(step)) return <Redirect href="/onboarding" />;
  return <StepScreen step={step} />;
}

function StepScreen({ step }: { step: StepId }) {
  const { t } = useTranslation();
  const answers = useOnboarding((s) => s.answers);
  const skip = useOnboarding((s) => s.skip);
  const visit = useOnboarding((s) => s.visit);
  const today = useMemo(() => new Date(), []);

  useEffect(() => {
    visit(step);
  }, [step, visit]);

  const go = () => {
    const next = nextAfter(step, useOnboarding.getState().answers);
    // B-28: son sorudan sonra açık rıza; rıza zaten verildiyse doğrudan hazırlık.
    router.push(next === 'preparing' ? (consentComplete(useOnboarding.getState().consent) ? '/onboarding/preparing' : '/onboarding/consent') : `/onboarding/${next}`);
  };

  const onSkip = canSkip(step)
    ? () => {
        skip(step);
        go();
      }
    : undefined;

  const key = step.toLowerCase();
  return (
    <StepScaffold
      title={t(`ob.${key}.title`)}
      hint={t(`ob.${key}.hint`, { defaultValue: '' })}
      progress={progressOf(step, answers)}
      onBack={() => router.back()}
      onSkip={step === 'OB9' ? undefined : onSkip}
      reaction={reactionFor(step, answers, today)}
      primary={step === 'OB9' ? undefined : { label: t('ob.continue'), disabled: !canContinue(step, answers), onPress: go }}
    >
      <StepBody step={step} today={today} onDone={go} />
    </StepScaffold>
  );
}

function StepBody({ step, today, onDone }: { step: StepId; today: Date; onDone: () => void }) {
  switch (step) {
    case 'OB3':
      return <NameStep />;
    case 'OB4':
      return <GoalStep />;
    case 'OB5':
      return <LastPeriodStep today={today} />;
    case 'OB5g':
      return <PregnancyStep today={today} />;
    case 'OB5p':
      return <PeriStep />;
    case 'OB6':
      return <RegularityStep />;
    case 'OB7':
      return <LengthsStep />;
    case 'OB8':
      return <SymptomsStep />;
    case 'OB9':
      return <NotifyStep onDone={onDone} />;
  }
}

// ----------------------------------------------------------------------------

function NameStep() {
  const { t } = useTranslation();
  const name = useOnboarding((s) => s.answers.displayName ?? '');
  const birthYear = useOnboarding((s) => s.answers.birthYear ?? null);
  const set = useOnboarding((s) => s.set);
  const [touched, setTouched] = useState(false);
  const check = validateName(name);
  const error = touched && !check.ok ? t(check.reason === 'empty' ? 'ob.ob3.errEmpty' : 'ob.ob3.errLong') : null;

  return (
    <View style={styles.gap}>
      <TextInput
        testID="name-input"
        value={name}
        onChangeText={(v) => {
          setTouched(true);
          set({ displayName: v.slice(0, LIMITS.name.max + 1) });
        }}
        placeholder={t('ob.ob3.placeholder')}
        placeholderTextColor={palette.ink500}
        autoCapitalize="words"
        autoComplete="given-name"
        maxLength={LIMITS.name.max + 1}
        style={[styles.input, error && styles.inputError]}
        accessibilityLabel={t('ob.ob3.title')}
      />
      {error && <Text style={styles.error}>{error}</Text>}
      <TextInput
        testID="birth-year-input"
        value={birthYear ? String(birthYear) : ''}
        onChangeText={(v) => {
          const n = Number(v.replace(/\D/g, '').slice(0, 4));
          set({ birthYear: n || null });
        }}
        placeholder={t('ob.ob3.birthYear')}
        placeholderTextColor={palette.ink500}
        keyboardType="number-pad"
        maxLength={4}
        style={styles.input}
        accessibilityLabel={t('ob.ob3.birthYear')}
      />
      <Text style={styles.hintSmall}>{t('ob.ob3.birthYearHint')}</Text>
    </View>
  );
}

const GOALS: { mode: Mode; emoji: string }[] = [
  { mode: 'cycle', emoji: '🌸' },
  { mode: 'ttc', emoji: '💜' },
  { mode: 'pregnancy', emoji: '🤰' },
  { mode: 'perimenopause', emoji: '🔥' },
];

function GoalStep() {
  const { t } = useTranslation();
  const mode = useOnboarding((s) => s.answers.mode);
  const setMode = useOnboarding((s) => s.setMode);
  return (
    <View style={styles.gap} accessibilityRole="radiogroup">
      {GOALS.map((g) => (
        <OptionCard
          key={g.mode}
          testID={`goal-${g.mode}`}
          emoji={g.emoji}
          title={t(`ob.ob4.${g.mode}.title`)}
          subtitle={t(`ob.ob4.${g.mode}.sub`)}
          selected={mode === g.mode}
          onPress={() => setMode(g.mode)}
        />
      ))}
    </View>
  );
}

function LastPeriodStep({ today }: { today: Date }) {
  const { t } = useTranslation();
  const { lastPeriodStart, lastPeriodUnknown } = useOnboarding((s) => s.answers);
  const set = useOnboarding((s) => s.set);
  const [error, setError] = useState<string | null>(null);

  return (
    <View style={styles.gap}>
      <DateField
        testID="last-period"
        value={lastPeriodStart ? parseISODate(lastPeriodStart) : null}
        maximumDate={today}
        minimumDate={addDays(today, -LIMITS.lastPeriodMaxDaysBack)}
        placeholder={t('ob.ob5.pick')}
        onChange={(d) => {
          const v = validateLastPeriod(d, today);
          if (!v.ok) return setError(t(v.reason === 'future' ? 'ob.ob5.errFuture' : 'ob.ob5.errOld'));
          setError(null);
          set({ lastPeriodStart: toISODate(d), lastPeriodUnknown: false });
        }}
      />
      {error && <Text style={styles.error}>{error}</Text>}
      <OptionCard
        testID="last-period-unknown"
        title={t('ob.ob5.unknown')}
        selected={lastPeriodUnknown === true}
        onPress={() => set({ lastPeriodUnknown: true, lastPeriodStart: null })}
      />
    </View>
  );
}

type PregKind = 'lmp' | 'edd' | 'unsure';

function PregnancyStep({ today }: { today: Date }) {
  const { t } = useTranslation();
  const set = useOnboarding((s) => s.set);
  const { lmpDate, gestationWeeks, gestationDays } = useOnboarding((s) => s.answers);
  const [kind, setKind] = useState<PregKind>('lmp');
  const [picked, setPicked] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  const apply = (r: ReturnType<typeof pregnancyFromLmp>) => {
    if (!r.ok) {
      const map = { lmpFuture: 'errLmpFuture', lmpTooOld: 'errLmpOld', eddTooFar: 'errEddFar', eddPast: 'errEddPast' } as const;
      setError(t(`ob.ob5g.${map[r.reason]}`));
      set({ lmpDate: null });
      return;
    }
    setError(null);
    set({ lmpDate: toISODate(r.lmp), gestationWeeks: r.weeks, gestationDays: r.days });
  };

  return (
    <View style={styles.gap}>
      {(['lmp', 'edd', 'unsure'] as const).map((k) => (
        <OptionCard
          key={k}
          testID={`preg-${k}`}
          title={t(`ob.ob5g.${k}`)}
          selected={kind === k}
          onPress={() => {
            setKind(k);
            // Görünen varsayılan (12+0) gerçekten seçili olsun; yoksa "Devam" sebepsiz kapalı kalıyordu.
            if (k === 'unsure') apply(pregnancyFromWeeks(gestationWeeks ?? 12, gestationDays ?? 0, today));
          }}
        />
      ))}
      {kind !== 'unsure' ? (
        <DateField
          key={kind}
          value={picked}
          minimumDate={kind === 'lmp' ? addDays(today, -LIMITS.lmpMaxWeeksBack * 7) : today}
          maximumDate={kind === 'lmp' ? today : addDays(today, LIMITS.eddMaxWeeksAhead * 7)}
          placeholder={t('ob.ob5.pick')}
          onChange={(d) => {
            setPicked(d);
            apply(kind === 'lmp' ? pregnancyFromLmp(d, today) : pregnancyFromEdd(d, today));
          }}
        />
      ) : (
        <View style={styles.row}>
          <View style={styles.flex}>
            <Stepper
              label={t('ob.ob5g.weeks')}
              value={gestationWeeks ?? 12}
              min={0}
              max={LIMITS.lmpMaxWeeksBack}
              format={String}
              onChange={(w) => apply(pregnancyFromWeeks(w, gestationDays ?? 0, today))}
            />
          </View>
          <View style={styles.flex}>
            <Stepper
              label={t('ob.ob5g.days')}
              value={gestationDays ?? 0}
              min={0}
              max={6}
              format={String}
              onChange={(d) => apply(pregnancyFromWeeks(gestationWeeks ?? 12, d, today))}
            />
          </View>
        </View>
      )}
      {error && <Text style={styles.error}>{error}</Text>}
      {lmpDate && !error && <Text style={styles.ok}>{`${gestationWeeks}+${gestationDays}`}</Text>}
    </View>
  );
}

function PeriStep() {
  const { t } = useTranslation();
  const range = useOnboarding((s) => s.answers.lastPeriodRange);
  const set = useOnboarding((s) => s.set);
  return (
    <View style={styles.gap} accessibilityRole="radiogroup">
      {(['lt1m', '1to3m', '3to12m', 'gt12m'] as PeriRange[]).map((r) => (
        <OptionCard key={r} testID={`peri-${r}`} title={t(`ob.ob5p.${r}`)} selected={range === r} onPress={() => set({ lastPeriodRange: r })} />
      ))}
    </View>
  );
}

function RegularityStep() {
  const { t } = useTranslation();
  const regularity = useOnboarding((s) => s.answers.regularity);
  const set = useOnboarding((s) => s.set);
  return (
    <View style={styles.gap} accessibilityRole="radiogroup">
      {(['regular', 'irregular', 'unsure', 'pcos'] as Regularity[]).map((r) => (
        <OptionCard key={r} testID={`reg-${r}`} title={t(`ob.ob6.${r}`)} selected={regularity === r} onPress={() => set({ regularity: r })} />
      ))}
    </View>
  );
}

function LengthsStep() {
  const { t } = useTranslation();
  const { cycleLength, periodLength } = useOnboarding((s) => s.answers);
  const set = useOnboarding((s) => s.set);
  useEffect(() => {
    if (!cycleLength || !periodLength) {
      set({ cycleLength: cycleLength ?? DEFAULTS.cycleLength, periodLength: periodLength ?? DEFAULTS.periodLength });
    }
  }, [cycleLength, periodLength, set]);

  const fmt = (n: number) => t('ob.ob7.days', { n });
  return (
    <View style={styles.gap}>
      <Stepper
        label={t('ob.ob7.cycle')}
        value={cycleLength ?? DEFAULTS.cycleLength}
        min={LIMITS.cycleLength.min}
        max={LIMITS.cycleLength.max}
        format={fmt}
        onChange={(n) => set({ cycleLength: n, lengthsEstimated: false })}
      />
      <Stepper
        label={t('ob.ob7.period')}
        value={periodLength ?? DEFAULTS.periodLength}
        min={LIMITS.periodLength.min}
        max={LIMITS.periodLength.max}
        format={fmt}
        onChange={(n) => set({ periodLength: n, lengthsEstimated: false })}
      />
      <OptionCard
        title={t('ob.ob7.unknown')}
        selected={false}
        onPress={() => set({ cycleLength: DEFAULTS.cycleLength, periodLength: DEFAULTS.periodLength, lengthsEstimated: true })}
      />
    </View>
  );
}

function SymptomsStep() {
  const { t } = useTranslation();
  const { mode, favoriteSymptoms } = useOnboarding((s) => s.answers);
  const set = useOnboarding((s) => s.set);
  const list = SYMPTOMS[mode ?? 'cycle'];
  const selected = favoriteSymptoms ?? [];
  // Çoklu seçimde tepki son dokunuştan 600 ms sonra güncellenir (OB-METİN).
  const [pending, setPending] = useState<string[] | null>(null);
  useEffect(() => {
    if (!pending) return;
    const id = setTimeout(() => {
      set({ favoriteSymptoms: pending });
      setPending(null);
    }, 600);
    return () => clearTimeout(id);
  }, [pending, set]);
  const current = pending ?? selected;

  const toggle = (s: string) => setPending(current.includes(s) ? current.filter((x) => x !== s) : [...current, s]);

  return (
    <View style={styles.chips}>
      {list.map((s) => (
        <Chip key={s} label={t(`ob.symptom.${s}`)} selected={current.includes(s)} onPress={() => toggle(s)} />
      ))}
      <Chip label={t('ob.ob8.none')} selected={favoriteSymptoms?.length === 0 && !pending} onPress={() => set({ favoriteSymptoms: [] })} />
    </View>
  );
}

function NotifyStep({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const mode = useOnboarding((s) => s.answers.mode ?? 'cycle');
  const notification = useOnboarding((s) => s.answers.notification);
  const set = useOnboarding((s) => s.set);
  const [slot, setSlot] = useState<NotifSlot>(notification?.slot ?? 'morning');
  const [busy, setBusy] = useState(false);

  const preview = { cycle: 'previewCycle', ttc: 'previewTtc', pregnancy: 'previewPregnancy', perimenopause: 'previewPeri' }[mode];

  const allow = async () => {
    setBusy(true);
    let granted = false;
    try {
      const res = await Notifications.requestPermissionsAsync();
      granted = res.granted;
    } catch {
      granted = false;
    }
    setBusy(false);
    set({ notification: { enabled: granted, slot, leadDays: 2 } });
    onDone();
  };

  const later = () => {
    set({ notification: { enabled: false, slot, leadDays: 2 } }); // iOS izni sorulmaz
    onDone();
  };

  return (
    <View style={styles.gap}>
      <View style={styles.preview} accessibilityLabel={t(`ob.ob9.${preview}`)}>
        <Text style={styles.previewHead}>{t('ob.ob9.preview')}</Text>
        <Text style={styles.previewText}>{t(`ob.ob9.${preview}`)}</Text>
      </View>
      <View style={styles.chips}>
        {(['morning', 'noon', 'evening'] as NotifSlot[]).map((s) => (
          <Chip key={s} label={t(`ob.ob9.${s}`)} selected={slot === s} onPress={() => setSlot(s)} />
        ))}
      </View>
      <Text style={styles.hintSmall}>{t('ob.ob9.privacy')}</Text>
      <View style={styles.gap}>
        <PrimaryAndGhost primary={t('ob.ob9.allow')} ghost={t('ob.ob9.later')} onPrimary={allow} onGhost={later} busy={busy} />
      </View>
    </View>
  );
}

function PrimaryAndGhost(p: { primary: string; ghost: string; onPrimary: () => void; onGhost: () => void; busy: boolean }) {
  return (
    <>
      <Button label={p.primary} onPress={p.onPrimary} loading={p.busy} />
      <Button label={p.ghost} kind="ghost" onPress={p.onGhost} disabled={p.busy} />
    </>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 10 },
  row: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  input: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: palette.ink800,
    backgroundColor: palette.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.line,
    paddingHorizontal: 14,
    height: 52,
  },
  inputError: { borderColor: palette.red600 },
  error: { fontFamily: fonts.medium, fontSize: 13, color: palette.red600 },
  ok: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.violet600 },
  preview: { backgroundColor: palette.white, borderRadius: radius.md, padding: 14, gap: 4 },
  previewHead: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.ink500 },
  previewText: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink800 },
  hintSmall: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500 },
});
