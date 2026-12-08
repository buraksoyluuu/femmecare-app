import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { Luna } from '@/components/fc/Luna';
import { fonts, palette, radius, spacing } from '@/theme/tokens';

import type { Reaction } from './model';

/** Onboarding ekran iskeleti (Figma OB3–OB9: üst bar + başlık + içerik + Devam). */
export function StepScaffold({
  title,
  hint,
  progress,
  onBack,
  onSkip,
  reaction,
  primary,
  children,
}: {
  title: string;
  hint?: string;
  progress?: { current: number; total: number };
  onBack?: () => void;
  onSkip?: () => void;
  reaction?: Reaction | null;
  primary?: { label: string; onPress: () => void; disabled?: boolean; loading?: boolean };
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.topBar}>
        {onBack ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t('ob.back')} hitSlop={12} onPress={onBack}>
            <Text style={styles.back}>‹</Text>
          </Pressable>
        ) : (
          <View style={styles.backSpacer} />
        )}
        {progress && (
          <View
            style={styles.progress}
            accessibilityRole="progressbar"
            accessibilityLabel={t('ob.progress', progress)}
            accessibilityValue={{ min: 0, max: progress.total, now: progress.current }}
          >
            {Array.from({ length: progress.total }, (_, i) => (
              <View key={i} style={[styles.bar, i < progress.current && styles.barOn]} />
            ))}
          </View>
        )}
        {onSkip && (
          <Pressable accessibilityRole="button" hitSlop={12} onPress={onSkip}>
            <Text style={styles.skip}>{t('ob.skip')}</Text>
          </Pressable>
        )}
      </View>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
        {children}
        <LunaReaction reaction={reaction ?? null} />
      </ScrollView>
      {primary && (
        <View style={styles.footer}>
          <Button label={primary.label} onPress={primary.onPress} disabled={primary.disabled} loading={primary.loading} />
        </View>
      )}
    </SafeAreaView>
  );
}

/** Luna tepkisi: 200 ms sonra yumuşak geçişle; VoiceOver okur; Devam'ı bekletmez (OB-METİN). */
export function LunaReaction({ reaction }: { reaction: Reaction | null }) {
  const { t } = useTranslation();
  const text = reaction ? t(reaction.key, reaction.params ?? {}) : null;
  const [shown, setShown] = useState<string | null>(null);
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!text) return;
    const id = setTimeout(() => {
      setShown(text);
      opacity.setValue(0);
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }).start();
      AccessibilityInfo.announceForAccessibility?.(text);
    }, 200);
    return () => clearTimeout(id);
  }, [text, opacity]);

  if (!text || !shown) return null;
  return (
    <Animated.View style={[styles.reaction, { opacity }]} testID="luna-reaction">
      <Luna size={28} />
      <View style={styles.bubble}>
        <Text style={styles.bubbleText}>{shown}</Text>
      </View>
    </Animated.View>
  );
}

/** Tek seçimli seçenek kartı (Figma OB4). */
export function OptionCard({
  emoji,
  title,
  subtitle,
  selected,
  onPress,
  testID,
}: {
  emoji?: string;
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      accessibilityState={{ selected, checked: selected }}
      onPress={onPress}
      style={[styles.option, selected && styles.optionOn]}
    >
      {emoji ? <Text style={styles.emoji}>{emoji}</Text> : null}
      <View style={styles.optionText}>
        <Text style={styles.optionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.optionSub}>{subtitle}</Text> : null}
      </View>
      <View style={[styles.radio, selected && styles.radioOn]}>{selected && <Text style={styles.check}>✓</Text>}</View>
    </Pressable>
  );
}

/** Onay satırı (Figma OB2). */
export function CheckRow({
  label,
  checked,
  onToggle,
  onRead,
  readLabel,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
  onRead?: () => void;
  readLabel?: string;
}) {
  return (
    <View style={styles.checkRow}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={label}
        onPress={onToggle}
        style={styles.checkHit}
      >
        <View style={[styles.box, checked && styles.boxOn]}>{checked && <Text style={styles.check}>✓</Text>}</View>
        <Text style={styles.checkLabel}>{label}</Text>
      </Pressable>
      {onRead && (
        <Pressable accessibilityRole="link" hitSlop={8} onPress={onRead}>
          <Text style={styles.read}>{readLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Sayı seçici: sınırda durur (OB7). */
export function Stepper({
  label,
  value,
  min,
  max,
  format,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  format: (n: number) => string;
  onChange: (n: number) => void;
}) {
  return (
    <View style={styles.stepper}>
      <Text style={styles.optionTitle}>{label}</Text>
      <View style={styles.stepperRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label} -1`}
          disabled={value <= min}
          onPress={() => onChange(Math.max(min, value - 1))}
          style={[styles.stepBtn, value <= min && styles.stepBtnOff]}
        >
          <Text style={styles.stepBtnText}>−</Text>
        </Pressable>
        <Text style={styles.stepValue} accessibilityLiveRegion="polite">
          {format(value)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label} +1`}
          disabled={value >= max}
          onPress={() => onChange(Math.min(max, value + 1))}
          style={[styles.stepBtn, value >= max && styles.stepBtnOff]}
        >
          <Text style={styles.stepBtnText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingTop: spacing.sm, minHeight: 36 },
  back: { fontFamily: fonts.bold, fontSize: 30, lineHeight: 32, color: palette.ink800, paddingHorizontal: 6 },
  backSpacer: { width: 8 },
  progress: { flex: 1, flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 5, borderRadius: 3, backgroundColor: palette.line },
  barOn: { backgroundColor: palette.violet600 },
  skip: { fontFamily: fonts.semibold, fontSize: 15, color: palette.ink600, paddingVertical: 6, paddingHorizontal: 4 },
  body: { paddingHorizontal: 20, paddingTop: spacing.lg, paddingBottom: spacing.xl, gap: 14 },
  title: { fontFamily: fonts.extrabold, fontSize: 21, color: palette.ink800 },
  hint: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink500 },
  footer: { paddingHorizontal: 20, paddingBottom: spacing.xl, paddingTop: spacing.sm },
  reaction: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  bubble: { backgroundColor: palette.white, borderRadius: 16, paddingHorizontal: 13, paddingVertical: 10, maxWidth: 260 },
  bubbleText: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 19, color: palette.ink800 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.white,
  },
  optionOn: { backgroundColor: palette.violet50, borderWidth: 2, borderColor: palette.violet600 },
  emoji: { fontSize: 18 },
  optionText: { flex: 1, gap: 1 },
  optionTitle: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink800 },
  optionSub: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: palette.line, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: palette.violet600, borderColor: palette.violet600 },
  check: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.white },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: palette.white, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12 },
  checkHit: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: palette.ink200, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: palette.violet600, borderColor: palette.violet600 },
  checkLabel: { flex: 1, fontFamily: fonts.semibold, fontSize: 13, color: palette.ink800 },
  read: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.violet600 },
  stepper: { backgroundColor: palette.white, borderRadius: radius.md, padding: 14, gap: 10 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: palette.violet50, alignItems: 'center', justifyContent: 'center' },
  stepBtnOff: { opacity: 0.4 },
  stepBtnText: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.violet600 },
  stepValue: { fontFamily: fonts.extrabold, fontSize: 20, color: palette.ink800 },
});
