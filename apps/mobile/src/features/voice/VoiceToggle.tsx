import { Feather } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { useVoicePref } from './coach';

/** Sesli rehberliği aç/kapat (tercih cihazda saklanır). */
export function VoiceToggle({ dark, light }: { dark?: boolean; light?: boolean }) {
  const { t } = useTranslation();
  const enabled = useVoicePref((s) => s.enabled);
  const toggle = useVoicePref((s) => s.toggle);
  const color = dark || light ? '#FFFFFF' : '#4B5570';
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: enabled }} aria-checked={enabled}
      accessibilityLabel={t('voice.toggle')}
      onPress={toggle}
      hitSlop={8}
      style={[styles.btn, dark && styles.dark, light && styles.light]}
    >
      <Feather name={enabled ? 'volume-2' : 'volume-x'} size={16} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#EEF0F4', alignItems: 'center', justifyContent: 'center' },
  dark: { backgroundColor: '#252B3D' },
  light: { backgroundColor: 'rgba(255,255,255,0.22)' },
});
