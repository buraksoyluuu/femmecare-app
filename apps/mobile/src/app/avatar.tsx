import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { Luna } from '@/components/fc/Luna';
import { type LunaBg, type LunaColor } from '@/components/fc/lunaSvg';
import { ScreenHeader } from '@/components/ScreenHeader';
import { track } from '@/features/analytics';
import { useProfile } from '@/features/cycle/api';
import { useEntitlements } from '@/features/platform/api';
import { openPaywall } from '@/features/pro/paywall';
import { useUpdateProfile } from '@/features/profile/api';
import { AVATARS, composeAvatar, parseAvatar, useBadges, useCheckBadges, WARDROBE, wardrobeAllowed, type Unlock } from '@/features/rewards/api';
import { LUNA_BG_OPTIONS, LUNA_COLOR_OPTIONS, parseLunaStyle } from '@/features/rewards/lunaStyle';
import { fonts, palette } from '@/theme/tokens';

type Tab = 'items' | 'color' | 'bg';

/**
 * M3 Luna'nın dolabı v2: Aksesuar · Renk · Arka plan sekmeleri, büyük önizleme, kilitli öğede nasıl açılacağı,
 * "Luna'yı ana ekranda göster". Profil simgesi (topluluk) Aksesuar sekmesinin altında.
 */
export default function AvatarScreen() {
  const profile = useProfile();
  const badges = useBadges();
  // Kilitler güncel olsun: dolap açılınca rozetler sunucuda yeniden hesaplanır (ör. ilk kayıt → Kahve, Nane).
  const { mutate: checkBadges } = useCheckBadges();
  useEffect(() => {
    checkBadges();
  }, [checkBadges]);
  // Seçimler sunucudaki hâlden başlar: profil ve rozetler gelmeden düzenleyici açılmaz.
  if (!profile.data || badges.isLoading) {
    return (
      <SafeAreaView style={styles.screen}>
        <ActivityIndicator style={{ marginTop: 80 }} color={palette.violet600} />
      </SafeAreaView>
    );
  }
  return <AvatarEditor key={profile.data.id} />;
}

function AvatarEditor() {
  const { t } = useTranslation();
  const profile = useProfile();
  const ent = useEntitlements();
  const update = useUpdateProfile();
  const badges = useBadges();
  const allowed = wardrobeAllowed((badges.data ?? []).map((b) => b.badge), ent.data);
  const cur = parseAvatar(profile.data?.avatar);
  const savedStyle = parseLunaStyle(profile.data?.luna_style, allowed);

  const [tab, setTab] = useState<Tab>('items');
  const [base, setBase] = useState(cur.base);
  const [items, setItems] = useState<string[]>(cur.items);
  const [color, setColor] = useState<LunaColor>(savedStyle.color);
  const [bg, setBg] = useState<LunaBg>(savedStyle.bg);
  const [home, setHome] = useState(savedStyle.home);
  const [toast, setToast] = useState(false);
  // Seri kartından "Aç" ile gelindiğinde hedef ödül Luna'nın üzerinde kilitli önizlemeyle açılır.
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const [peek, setPeek] = useState<string | null>(() => {
    const w = WARDROBE.find((x) => x.id === focus);
    return w && !allowed[w.requires] ? w.id : null;
  });
  const peekItem = WARDROBE.find((x) => x.id === peek && !allowed[x.requires]) ?? null;


  const worn = useMemo(() => items.filter((id) => { const w = WARDROBE.find((x) => x.id === id); return !!w && allowed[w.requires]; }), [items, allowed]);
  const avatar = composeAvatar(base, items, allowed);
  const dirty =
    avatar !== (profile.data?.avatar ?? '🌸') || color !== savedStyle.color || bg !== savedStyle.bg || home !== savedStyle.home;

  const locked = (req: Unlock, id?: string) => {
    if (req === 'pro') return openPaywall('wardrobe');
    // Kilitli ödül: Luna'nın üzerinde dene (kaydedilmez), nasıl açılacağını göster.
    if (id) setPeek((p) => (p === id ? null : id));
  };

  const save = () =>
    update.mutate(
      { avatar, luna_style: { color, bg, home } },
      {
        onSuccess: () => {
          track('wardrobe_saved', { item_count: worn.length, color, bg });
          setToast(true);
          setTimeout(() => router.back(), 900);
        },
      },
    );

  const label = worn.length ? worn.map((id) => t(`avatar.items.${id}`)).join(' · ') : t('avatar.plain');

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('avatar.title')} />
      {toast && (
        <View style={styles.toast} accessibilityLiveRegion="polite">
          <Text style={styles.toastText}>✅ {t('avatar.savedToast')}</Text>
        </View>
      )}
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.stage}>
          <Luna size={170} items={peekItem ? [...worn, peekItem.id] : worn} color={color} backdrop={bg === 'none' ? 'rose' : bg} />
          {peekItem ? (
            <View style={[styles.pill, styles.peekPill]} accessibilityLiveRegion="polite">
              <Text style={styles.pillText}>🔒 {t(`avatar.items.${peekItem.id}`)} · {t(`avatar.unlock.${peekItem.requires}`)}</Text>
            </View>
          ) : (
            <View style={styles.pill}>
              <Text style={styles.pillText}>{label}</Text>
            </View>
          )}
        </View>

        <View style={styles.tabs} accessibilityRole="tablist">
          {(['items', 'color', 'bg'] as Tab[]).map((k) => (
            <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} aria-selected={tab === k} onPress={() => setTab(k)} style={[styles.tab, tab === k && styles.tabOn]}>
              <Text style={[styles.tabText, tab === k && styles.tabTextOn]}>{t(`avatar.tabs.${k}`)}</Text>
            </Pressable>
          ))}
        </View>

        {tab === 'items' && (
          <View style={styles.grid}>
            <Cell
              selected={worn.length === 0}
              title={t('avatar.plain')}
              sub={t('avatar.open')}
              onPress={() => setItems([])}
              preview={<Luna size={64} color={color} />}
            />
            {WARDROBE.map((w) => {
              const ok = allowed[w.requires];
              const on = items.includes(w.id) && ok;
              return (
                <Cell
                  key={w.id}
                  selected={on}
                  locked={!ok}
                  title={t(`avatar.items.${w.id}`)}
                  sub={ok ? (on ? `✓ ${t('avatar.wearing')}` : t('avatar.open')) : `🔒 ${t(`avatar.unlock.${w.requires}`)}`}
                  onPress={() => (ok ? setItems((s) => (s.includes(w.id) ? s.filter((x) => x !== w.id) : [...s, w.id])) : locked(w.requires, w.id))}
                  preview={<Luna size={64} items={[w.id]} color={color} />}
                />
              );
            })}
          </View>
        )}

        {tab === 'color' && (
          <View style={styles.grid}>
            {LUNA_COLOR_OPTIONS.map((c) => {
              const ok = allowed[c.requires];
              return (
                <Cell
                  key={c.id}
                  selected={color === c.id}
                  locked={!ok}
                  title={t(`avatar.colors.${c.id}`)}
                  sub={ok ? (color === c.id ? `✓ ${t('avatar.selected')}` : t('avatar.open')) : `🔒 ${t(`avatar.unlock.${c.requires}`)}`}
                  onPress={() => (ok ? setColor(c.id) : locked(c.requires))}
                  preview={<Luna size={64} items={worn} color={c.id} />}
                />
              );
            })}
          </View>
        )}

        {tab === 'bg' && (
          <View style={styles.grid}>
            {LUNA_BG_OPTIONS.map((b) => {
              const ok = allowed[b.requires];
              return (
                <Cell
                  key={b.id}
                  selected={bg === b.id}
                  locked={!ok}
                  title={t(`avatar.bgs.${b.id}`)}
                  sub={ok ? (bg === b.id ? `✓ ${t('avatar.selected')}` : t('avatar.open')) : `🔒 ${t(`avatar.unlock.${b.requires}`)}`}
                  onPress={() => (ok ? setBg(b.id) : locked(b.requires))}
                  preview={<Luna size={64} items={worn} color={color} backdrop={b.id} />}
                />
              );
            })}
          </View>
        )}

        <View style={styles.homeRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.homeTitle}>{t('avatar.showHome')}</Text>
            <Text style={styles.homeSub}>{t('avatar.showHomeSub')}</Text>
          </View>
          <Switch value={home} onValueChange={setHome} trackColor={{ true: palette.rose500, false: palette.ink200 }} thumbColor={palette.white} accessibilityLabel={t('avatar.showHome')} />
        </View>

        {tab === 'items' && (
          <>
            <Text style={styles.h}>{t('avatar.pick')}</Text>
            <Text style={styles.hint}>{t('avatar.iconHint')}</Text>
            <View style={styles.icons}>
              {AVATARS.map((a, i) => (
                <Pressable key={a} accessibilityRole="radio" accessibilityLabel={`${t('avatar.pick')} ${i + 1}`} accessibilityState={{ selected: base === a }} aria-selected={base === a} onPress={() => setBase(a)} style={[styles.icon, base === a && styles.iconOn]}>
                  <Text style={styles.iconText}>{a}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
      </ScrollView>
      <View style={styles.footer}>
        <Button label={update.isSuccess && !dirty ? t('avatar.saved') : t('common.save')} onPress={save} loading={update.isPending} disabled={!dirty} />
      </View>
    </SafeAreaView>
  );
}

function Cell({ selected, locked, title, sub, onPress, preview }: { selected: boolean; locked?: boolean; title: string; sub: string; onPress: () => void; preview: ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled: locked }} aria-selected={selected} onPress={onPress} style={[styles.cell, selected && styles.cellOn]}>
      <View style={locked ? styles.dim : undefined}>{preview}</View>
      <Text style={styles.cellTitle} numberOfLines={1}>{title}</Text>
      <Text style={[styles.cellSub, selected && styles.cellSubOn, locked && styles.cellSubLocked]} numberOfLines={2}>{sub}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  peekPill: { backgroundColor: '#FFF3D6' },
  screen: { flex: 1, backgroundColor: palette.ink50 },
  body: { padding: 15, gap: 14, paddingBottom: 40 },
  stage: { alignItems: 'center', backgroundColor: palette.white, borderRadius: 24, paddingVertical: 16, gap: 8 },
  pill: { backgroundColor: palette.white, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1, borderColor: palette.line },
  pillText: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink800 },
  tabs: { flexDirection: 'row', backgroundColor: palette.ink100, borderRadius: 14, padding: 4 },
  tab: { flex: 1, height: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: palette.white },
  tabText: { fontFamily: fonts.semibold, fontSize: 14.5, color: palette.ink600 },
  tabTextOn: { fontFamily: fonts.extrabold, color: palette.ink800 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: '31%', flexGrow: 1, maxWidth: '33%', backgroundColor: palette.white, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 6, alignItems: 'center', gap: 4, borderWidth: 2, borderColor: 'transparent' },
  cellOn: { borderColor: palette.rose500 },
  dim: { opacity: 0.35 },
  cellTitle: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink800, textAlign: 'center' },
  cellSub: { fontFamily: fonts.semibold, fontSize: 12.5, color: '#15803D', textAlign: 'center' },
  cellSubOn: { color: palette.rose500 },
  cellSubLocked: { color: palette.ink600 },
  homeRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: palette.white, borderRadius: 16, padding: 14, gap: 12 },
  homeTitle: { fontFamily: fonts.bold, fontSize: 15, color: palette.ink800 },
  homeSub: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink600 },
  h: { fontFamily: fonts.extrabold, fontSize: 16, color: palette.ink800, marginTop: 6 },
  hint: { fontFamily: fonts.medium, fontSize: 13.5, color: palette.ink600 },
  icons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  icon: { width: 56, height: 56, borderRadius: 28, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  iconOn: { borderColor: palette.rose500, backgroundColor: palette.rose100 },
  iconText: { fontSize: 26 },
  footer: { padding: 15, paddingTop: 8, backgroundColor: palette.ink50, borderTopWidth: 1, borderTopColor: palette.line },
  toast: { position: 'absolute', top: 56, left: 15, right: 15, zIndex: 10, backgroundColor: palette.ink900, borderRadius: 14, padding: 14 },
  toastText: { fontFamily: fonts.bold, fontSize: 14.5, color: palette.white },
});
