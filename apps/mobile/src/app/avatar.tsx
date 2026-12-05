import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useProfile } from '@/features/cycle/api';
import { useEntitlements } from '@/features/platform/api';
import { openPaywall } from '@/features/pro/paywall';
import { useUpdateProfile } from '@/features/profile/api';
import { AVATARS, composeAvatar, parseAvatar, useBadges, WARDROBE, wardrobeAllowed } from '@/features/rewards/api';
import { fonts, palette } from '@/theme/tokens';

/** AV1–AV3 avatar ve dolap. Topluluk ve partner görünümünde kullanılır. */
export default function AvatarScreen() {
  const { t } = useTranslation();
  const profile = useProfile();
  const ent = useEntitlements();
  const update = useUpdateProfile();
  const cur = parseAvatar(profile.data?.avatar);
  const [base, setBase] = useState(cur.base);
  const [items, setItems] = useState<string[]>(cur.items);
  const badges = useBadges();
  const allowed = wardrobeAllowed((badges.data ?? []).map((b) => b.badge), ent.data);
  const preview = composeAvatar(base, items, allowed);

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('avatar.title')} />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.preview}>
          <Text style={styles.previewText}>{preview}</Text>
        </View>
        <Text style={styles.h}>{t('avatar.pick')}</Text>
        <View style={styles.grid}>
          {AVATARS.map((a) => (
            <Pressable key={a} accessibilityRole="radio" accessibilityLabel={`${t('avatar.title', { defaultValue: 'Avatar' })} ${AVATARS.indexOf(a) + 1}`} accessibilityState={{ selected: base === a }} aria-selected={base === a} onPress={() => setBase(a)} style={[styles.cell, base === a && styles.cellOn]}>
              <Text style={styles.cellText}>{a}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.h}>{t('avatar.wardrobe')}</Text>
        {WARDROBE.map((w) => {
          const ok = allowed[w.requires];
          const on = items.includes(w.id);
          return (
            <Pressable
              key={w.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on && ok, disabled: !ok }} aria-checked={on && ok} aria-disabled={!ok}
              style={[styles.item, on && ok && styles.cellOn]}
              onPress={() => (ok ? setItems((s) => (on ? s.filter((x) => x !== w.id) : [...s, w.id])) : w.requires === 'pro' ? openPaywall('wardrobe') : undefined)}
            >
              <Text style={styles.cellText}>{ok ? w.emoji : '🔒'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{t(`avatar.items.${w.id}`)}</Text>
                <Text style={styles.itemSub}>{t(`avatar.unlock.${w.requires}`)}</Text>
              </View>
            </Pressable>
          );
        })}
        <Button label={t('common.save')} onPress={() => update.mutate({ avatar: preview })} loading={update.isPending} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 12, paddingBottom: 40 },
  preview: { alignSelf: 'center', width: 110, height: 110, borderRadius: 55, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  previewText: { fontSize: 44 },
  h: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.ink800 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: 56, height: 56, borderRadius: 28, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  cellOn: { borderColor: palette.rose500, backgroundColor: palette.rose100 },
  cellText: { fontSize: 26 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: palette.white, borderRadius: 16, padding: 12, borderWidth: 2, borderColor: 'transparent' },
  itemTitle: { fontFamily: fonts.bold, fontSize: 13, color: palette.ink800 },
  itemSub: { fontFamily: fonts.medium, fontSize: 11, color: palette.ink500 },
});
