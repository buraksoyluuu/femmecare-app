import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { fonts, palette } from '@/theme/tokens';

/** Alt gezinme (Figma BottomNav-A): Bugün · Takvim & Analiz · Topluluk · Ağrı & Sakinleşme · Profil */
export default function TabsLayout() {
  const { t } = useTranslation();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.rose500,
        tabBarInactiveTintColor: palette.ink500,
        tabBarLabelStyle: { fontFamily: fonts.bold, fontSize: 9 },
        tabBarStyle: { backgroundColor: palette.white, borderTopColor: '#ECEEF3' },
      }}
    >
      <Tabs.Screen name="today" options={{ title: t('tabs.today'), tabBarIcon: ({ color }) => <Feather name="home" size={18} color={color as string} /> }} />
      <Tabs.Screen
        name="calendar"
        options={{ title: t('tabs.calendar'), tabBarIcon: ({ color }) => <Feather name="trending-up" size={18} color={color as string} /> }}
      />
      <Tabs.Screen
        name="community"
        options={{ title: t('tabs.community'), tabBarIcon: ({ color }) => <MaterialCommunityIcons name="comment-multiple-outline" size={18} color={color as string} /> }}
      />
      <Tabs.Screen
        name="relief"
        options={{ title: t('tabs.relief'), tabBarIcon: ({ color }) => <MaterialCommunityIcons name="spa-outline" size={18} color={color as string} /> }}
      />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), tabBarIcon: ({ color }) => <Feather name="user" size={18} color={color as string} /> }} />
    </Tabs>
  );
}
