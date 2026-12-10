import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { useProfile } from '@/features/cycle/api';
import { useUnreadCount } from '@/features/notifications/inbox';
import { shadow } from '@/features/cycle/components';
import { modeConfig } from '@/features/mode/config';
import type { Mode } from '@/features/onboarding/model';
import { pregnancyInfo } from '@/features/tools/pregnancy';
import { useEntitlements } from '@/features/platform/api';
import { parseAvatar } from '@/features/rewards/api';
import { useMyLuna } from '@/features/rewards/useLunaLook';
import { TourTarget } from '@/features/tour/TourTarget';
import { Luna } from '@/components/fc/Luna';
import { fonts, palette } from '@/theme/tokens';

/**
 * Ana sekmelerin ortak üst alanı (Figma "Header"): avatar, FemmeCare & Pair, bildirim, PRO, Luna değneği
 *. Tüm sekmelerde aynı görünür.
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
  const unread = useUnreadCount();
  const myLuna = useMyLuna();

  return (
    <View style={styles.header}>
      <View style={styles.row}>
        {/* Madde 12: sol tarafta yalnızca marka işareti (eylem değil); en fazla 3 eylem: bildirim, PRO, Luna. */}
        <LinearGradient colors={['#E7728A', '#CF4F67']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.avatar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Text style={styles.avatarText}>☾</Text>
        </LinearGradient>
        <View style={styles.flex}>
          <Text style={styles.title}>
            {t('today.appTitle')}
            <Text style={styles.accent}>{t('today.appAccent')}</Text>
          </Text>
          <Text style={styles.sub} numberOfLines={1}>
            {t(modeConfig(mode).headerSub, { w: preg && profile.data?.pregnancy_lmp ? pregnancyInfo(profile.data.pregnancy_lmp, new Date()).week : '—' })}
          </Text>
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
        {/* Madde 6: ücretsizde "✨ PRO'ya geç", PRO'da "✓ PRO" — durum ile çağrı ayrışır. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={pro ? t('header.proActive') : t('header.goPro')}
          style={[styles.pro, pro && styles.proOn]}
          onPress={() => router.push({ pathname: '/paywall', params: { trigger: 'profile' } })}
        >
          {pro ? <MaterialCommunityIcons name="check-decagram" size={13} color="#1E8E5A" /> : <Text style={{ fontSize: 12 }}>✨</Text>}
          <Text style={[styles.proText, pro && styles.proTextOn]} numberOfLines={1}>{pro ? t('header.proActive') : t('header.goPro')}</Text>
        </Pressable>
        <TourTarget id="luna">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('today.luna')}
          accessibilityHint={t('header.lunaHint')}
          style={styles.wand}
          onPress={() => router.push('/luna')}
          onLongPress={() => router.push('/avatar')}
        >
          {/* Figma header: Luna'nın kendisi (dolabıyla) — dokununca Luna AI */}
          <Luna size={30} items={myLuna.items} color={myLuna.color} />
        </Pressable>
        </TourTarget>
      </View>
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
  sub: { fontFamily: fonts.medium, fontSize: 12.5, color: '#62687C', marginTop: 2 },
  bell: { width: 40, height: 40, borderRadius: 20, backgroundColor: palette.ink100, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 4, right: 3, width: 7, height: 7, borderRadius: 4, backgroundColor: '#F0506B', borderWidth: 1.5, borderColor: palette.ink100 },
  proOn: { backgroundColor: '#E3F6EC' },
  proTextOn: { color: '#1E8E5A' },
  pro: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFF1C7', borderRadius: 20, paddingHorizontal: 12, height: 40 },
  proText: { fontFamily: fonts.extrabold, fontSize: 12.5, color: '#7C4A03' },
  wand: { width: 40, height: 40, borderRadius: 20, backgroundColor: palette.violet50, alignItems: 'center', justifyContent: 'center' },
});
