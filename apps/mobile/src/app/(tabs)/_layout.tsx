import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useProfile } from '@/features/cycle/api';
import { CelebrateHost } from '@/features/rewards/CelebrateHost';

import { fonts, palette } from '@/theme/tokens';

/**
 * Alt gezinme: ekranlar moda göre değişse de sekme adları sabit kalır (B-34),
 * mod değiştiren kullanıcı yönünü kaybetmesin. Bugün · Takvim · Topluluk · Rahatla/Doğum · Profil
 */
export default function TabsLayout() {
  const { t } = useTranslation();
  const preg = useProfile().data?.mode === 'pregnancy';
  return (
    <>
    <CelebrateHost />
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.rose500,
        tabBarInactiveTintColor: palette.ink500,
        tabBarLabelStyle: { fontFamily: fonts.bold, fontSize: 12.5 },
        tabBarStyle: { backgroundColor: palette.white, borderTopColor: '#ECEEF3' },
      }}
    >
      <Tabs.Screen
        name="today"
        options={{
          title: t('tabs.today'),
          tabBarIcon: ({ color }) => (preg ? <MaterialCommunityIcons name="baby-face-outline" size={19} color={color as string} /> : <Feather name="home" size={18} color={color as string} />),
        }}
      />
      <Tabs.Screen
        name="months"
        options={{ href: preg ? undefined : null, title: t('tabs.calendar'), tabBarIcon: ({ color }) => <Feather name="calendar" size={18} color={color as string} /> }}
      />
      <Tabs.Screen
        name="calendar"
        options={{ href: preg ? null : undefined, title: t('tabs.calendar'), tabBarIcon: ({ color }) => <Feather name="trending-up" size={18} color={color as string} /> }}
      />
      <Tabs.Screen
        name="community"
        options={{ title: t('tabs.community'), tabBarIcon: ({ color }) => <MaterialCommunityIcons name="comment-multiple-outline" size={18} color={color as string} /> }}
      />
      <Tabs.Screen
        name="relief"
        options={{ href: preg ? null : undefined, title: t('tabs.relief'), tabBarIcon: ({ color }) => <MaterialCommunityIcons name="spa-outline" size={18} color={color as string} /> }}
      />
      <Tabs.Screen
        name="labor"
        options={{ href: preg ? undefined : null, title: t('tabs.labor'), tabBarIcon: ({ color }) => <MaterialCommunityIcons name="timer-outline" size={19} color={color as string} /> }}
      />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), tabBarIcon: ({ color }) => <Feather name="user" size={18} color={color as string} /> }} />
    </Tabs>
    </>
  );
}
