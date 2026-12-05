import { ActivityIndicator, Pressable, StyleSheet, Text, type PressableProps, type TextStyle, type ViewStyle } from 'react-native';

import { palette, radius, spacing, typography } from '@/theme/tokens';

/**
 * FC/Button (Figma 112:23).
 * Primary: ana aksiyon · Dark: Apple ile devam et · Light: Google ile devam et ·
 * Outline/Soft: ikincil · Ghost: "Şimdi değil" · Danger: yıkıcı · Disabled: pasif (disabled prop'u ile).
 */
export type ButtonKind = 'primary' | 'dark' | 'light' | 'outline' | 'soft' | 'ghost' | 'danger';

type Props = Omit<PressableProps, 'children'> & {
  label: string;
  kind?: ButtonKind;
  loading?: boolean;
};

const container: Record<ButtonKind | 'disabled', ViewStyle> = {
  primary: {
    backgroundColor: palette.rose500,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  dark: { backgroundColor: palette.ink900 },
  light: { backgroundColor: palette.white, borderWidth: 1.5, borderColor: palette.ink200 },
  outline: { borderWidth: 1.5, borderColor: palette.rose500 },
  soft: { backgroundColor: palette.rose100 },
  ghost: {},
  danger: {},
  disabled: { backgroundColor: palette.ink150, shadowOpacity: 0, elevation: 0, borderWidth: 0 },
};

const label: Record<ButtonKind | 'disabled', TextStyle> = {
  primary: { color: palette.white },
  dark: { color: palette.white },
  light: { color: palette.ink800 },
  outline: { color: palette.rose500 },
  soft: { color: palette.rose700 },
  ghost: { color: palette.ink600 },
  danger: { color: palette.red600 },
  disabled: { color: palette.ink400 },
};

export function Button({ label: text, kind = 'primary', loading, disabled, style, ...rest }: Props) {
  const isDisabled = Boolean(disabled || loading);
  const variant = disabled ? 'disabled' : kind;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: !!loading }} aria-disabled={isDisabled} aria-busy={!!loading}
      disabled={isDisabled}
      style={(state) => [
        styles.base,
        container[variant],
        state.pressed && styles.pressed,
        typeof style === 'function' ? style(state) : style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={label[variant].color as string} />
      ) : (
        <Text style={[styles.label, label[variant]]} numberOfLines={1}>
          {text}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 46,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
  },
  pressed: { opacity: 0.85 },
  label: { ...typography.button },
});
