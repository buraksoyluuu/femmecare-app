import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { useProfile } from '@/features/cycle/api';
import { useUnreadCount } from '@/features/notifications/inbox';
import { shadow } from '@/features/cycle/components';
import type { Mode } from '@/features/onboarding/model';
import { useEntitlements } from '@/features/platform/api';
import { useUpdateProfile } from '@/features/profile/api';
import { parseAvatar } from '@/features/rewards/api';
import { fonts, palette } from '@/theme/tokens';

/**
 * Ana sekmelerin ortak üst alanı (Figma "Header"): avatar, FemmeCare & Pair, bildirim, PRO, Luna değneği
 * ve mod segmenti. Tüm sekmelerde aynı görünür.
 */
export function AppHeader() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';
  const profile = useProfile();
  const ent = useEntitlements();
  const mode = (profile.data?.mode ?? 'cycle') as Mode;
  const pro = ent.data?.pro ?? false;
  const name = profile.data?.display_name?.trim();
  const initial = profile.data?.avatar ? parseAvatar(profile.data.avatar).base : (name?.[0] ?? 'F').toLocaleUpperCase(locale);
  const preg = mode === 'pregnancy';
  const update = useUpdateProfile();
  const unread = useUnreadCount();
  const toCycle = () =>
    Alert.alert(t('today.toCycleTitle'), t('today.toCycleBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('today.toCycleOk'), onPress: () => update.mutate({ mode: 'cycle' }) },
    ]);

  return (
    <View style={styles.header}>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('tabs.profile')} onPress={() => router.push('/(tabs)/profile')}>
          <LinearGradient colors={['#E7728A', '#CF4F67']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </LinearGradient>
        </Pressable>
        <View style={styles.flex}>
          <Text style={styles.title}>
            {t('today.appTitle')}
            <Text style={styles.accent}>{t('today.appAccent')}</Text>
          </Text>
          <Text style={styles.sub}>{t(preg ? 'pregHome.appSub' : mode === 'perimenopause' ? 'periHome.appSub' : 'today.appSub')}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={unread ? `${t('today.notifications')} (${unread})` : t('today.notifications')}
          style={styles.bell}
          onPress={() => router.push('/notifications')}
        >
          <Feather name="bell" size={14} color="#4B5570" />
          {unread > 0 && <View style={styles.dot} />}
        </Pressable>
        <Pressable accessibilityRole="button" style={styles.pro} onPress={() => router.push({ pathname: '/paywall', params: { trigger: 'profile' } })}>
          <MaterialCommunityIcons name="crown" size={13} color="#D98A0B" />
          <Text style={styles.proText}>{pro ? '✓ ' : ''}{t('today.pro')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={t('today.luna')} style={styles.wand} onPress={() => router.push('/luna')}>
          <MaterialCommunityIcons name="magic-staff" size={15} color={palette.violet600} />
        </Pressable>
      </View>
      {mode === 'perimenopause' ? (
        <View style={styles.segment} accessibilityRole="tablist">
          <Pressable accessibilityRole="tab" accessibilityState={{ selected: false }} aria-selected={false} onPress={toCycle} style={styles.seg}>
            <Text style={styles.segText}>{t('today.modeCycleShort')}</Text>
          </Pressable>
          <Pressable accessibilityRole="tab" accessibilityState={{ selected: false }} aria-selected={false} onPress={() => router.push('/tools/start-pregnancy')} style={styles.seg}>
            <Text style={styles.segText}>{t('today.modePregnancyShort')}</Text>
          </Pressable>
          <View accessibilityRole="tab" accessibilityState={{ selected: true }} aria-selected={true} style={[styles.seg, styles.segOn]}>
            <Text style={[styles.segText, styles.segTextOn]}>{t('today.modePeri')}</Text>
          </View>
        </View>
      ) : (
      <View style={styles.segment} accessibilityRole="tablist">
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: !preg }} aria-selected={!preg}
          onPress={() => preg && router.push('/tools/end-pregnancy')}
          style={[styles.seg, !preg && styles.segOn]}
        >
          <Text style={[styles.segText, !preg && styles.segTextOn]}>{t('today.modeCycle')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: preg }} aria-selected={preg}
          onPress={() => !preg && router.push('/tools/start-pregnancy')}
          style={[styles.seg, preg && styles.segOn]}
        >
          <MaterialCommunityIcons name="human-pregnant" size={13} color={palette.violet600} />
          <Text style={[styles.segText, preg && styles.segTextOn]}>{t('today.modePregnancy')}</Text>
        </Pressable>
      </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: palette.white, paddingHorizontal: 15, paddingTop: 8, paddingBottom: 9, gap: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F3' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  flex: { flex: 1 },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.white },
  title: { fontFamily: fonts.extrabold, fontSize: 14.5, color: palette.ink800 },
  accent: { color: '#F0506B' },
  sub: { fontFamily: fonts.medium, fontSize: 11, color: '#62687C', marginTop: 2 },
  bell: { width: 40, height: 40, borderRadius: 20, backgroundColor: palette.ink100, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 4, right: 3, width: 7, height: 7, borderRadius: 4, backgroundColor: '#F0506B', borderWidth: 1.5, borderColor: palette.ink100 },
  pro: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFF1C7', borderRadius: 20, paddingHorizontal: 12, height: 40 },
  proText: { fontFamily: fonts.extrabold, fontSize: 11, color: '#7C4A03' },
  wand: { width: 40, height: 40, borderRadius: 20, backgroundColor: palette.violet50, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', backgroundColor: palette.ink150, borderRadius: 20, padding: 3, height: 40 },
  seg: { flex: 1, flexDirection: 'row', gap: 4, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: palette.white, ...shadow },
  segText: { fontFamily: fonts.bold, fontSize: 12, color: '#6B7286' },
  segTextOn: { color: palette.ink800 },
});
