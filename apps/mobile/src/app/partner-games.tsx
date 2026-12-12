import { router, Redirect } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { features } from '@/config/features';
import { Button } from '@/components/fc/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import {
  DECKS, drawCard, MOODS, REACTIONS, useAnswerMood, useGamesStatus, useGuess, useOptIn, useOptOut, useReact, useSendCard,
  type Deck, type Mood,
} from '@/features/partner/games';
import { useIsAccount } from '@/features/platform/api';
import { fonts, palette } from '@/theme/tokens';

/** 13a–c +18 çift oyunları, C1 katılım onayı, C2 kart gönderildi, C3 ruh halimi tahmin et. ⚖️ */
/** Partner özelliği kapalıyken (varsayılan) derin bağlantı/bildirimle gelinse de ana sayfaya döner. */
export default function PartnerGamesGate() {
  if (!features.partner) return <Redirect href="/" />;
  return <PartnerGames />;
}

function PartnerGames() {
  const { t } = useTranslation();
  const account = useIsAccount();
  const status = useGamesStatus(account);
  const s = status.data;

  if (!account || status.isLoading) {
    return (
      <SafeAreaView style={styles.screen}>
        <ScreenHeader title={t('games.title')} />
        <ActivityIndicator color={palette.violet600} style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('games.title')} />
      <ScrollView contentContainerStyle={styles.body}>
        {!s?.linked ? (
          <View style={styles.card}>
            <Text style={styles.text}>{t('games.needPartner')}</Text>
            <Button label={t('partner.title')} onPress={() => router.replace('/partner')} />
          </View>
        ) : !s.me ? (
          <OptIn />
        ) : !s.partner ? (
          <View style={styles.card}>
            <Text style={styles.big}>⏳</Text>
            <Text style={styles.cardTitle}>{t('games.waitingPartner')}</Text>
            <Text style={styles.text}>{t('games.waitingBody')}</Text>
            <LeaveLink />
          </View>
        ) : (
          <Play />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function OptIn() {
  const { t } = useTranslation();
  const opt = useOptIn();
  const [age, setAge] = useState(false);
  const [share, setShare] = useState(false);
  const [notify, setNotify] = useState(true);
  return (
    <View style={styles.card}>
      <Text style={styles.big}>💞</Text>
      <Text style={styles.cardTitle}>{t('games.optin.title')}</Text>
      <Text style={styles.text}>{t('games.optin.body')}</Text>
      <Check on={age} onPress={() => setAge(!age)} label={`${t('games.optin.age')} *`} />
      <Check on={share} onPress={() => setShare(!share)} label={`${t('games.optin.share')} *`} />
      <View style={styles.row}>
        <Text style={[styles.text, { flex: 1 }]}>{t('games.optin.notify')}</Text>
        <Switch value={notify} onValueChange={setNotify} trackColor={{ true: palette.rose500 }} />
      </View>
      <Text style={styles.muted}>🔒 {t('games.optin.privacy')}</Text>
      <Button label={t('games.optin.accept')} disabled={!age || !share} loading={opt.isPending} onPress={() => opt.mutate({ p_age18: age, p_share: share, p_notify: notify })} />
      <Button kind="ghost" label={t('games.optin.decline')} onPress={() => router.back()} />
    </View>
  );
}

function Play() {
  const { t, i18n } = useTranslation();
  const status = useGamesStatus(true);
  const s = status.data!;
  const send = useSendCard();
  const react = useReact();
  const guess = useGuess();
  const answer = useAnswerMood();
  const [deck, setDeck] = useState<Deck>('romance');
  const [card, setCard] = useState(() => drawCard('romance'));
  const [sent, setSent] = useState(false);
  const [pick, setPick] = useState<Mood | null>(null);
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';

  const switchDeck = (d: Deck) => {
    setDeck(d);
    setCard(drawCard(d));
    setSent(false);
  };

  return (
    <>
      <View style={styles.tabs}>
        {(Object.keys(DECKS) as Deck[]).map((d) => (
          <Pressable key={d} accessibilityRole="tab" accessibilityState={{ selected: deck === d }} aria-selected={deck === d} onPress={() => switchDeck(d)} style={[styles.tab, deck === d && styles.tabOn]}>
            <Text style={[styles.tabText, deck === d && styles.tabTextOn]}>{t(`games.deck.${d}`)}</Text>
          </Pressable>
        ))}
      </View>
      <View style={[styles.playCard, deck === 'empathy' && { backgroundColor: '#E8EAFD' }, deck === 'truth' && { backgroundColor: '#FFF3D6' }]}>
        <Text style={styles.deckLabel}>{t(`games.deck.${deck}`).toUpperCase()}</Text>
        <Text style={styles.cardText}>“{t(`games.cards.${deck}.${card}`)}”</Text>
        {sent && <Text style={styles.sentText}>✓ {t('games.sent')}</Text>}
      </View>
      <View style={styles.row}>
        <Button style={{ flex: 1 }} kind="light" label={t('games.draw')} onPress={() => { setCard(drawCard(deck, card)); setSent(false); }} />
        <Button
          style={{ flex: 1 }}
          label={t('games.send')}
          disabled={sent}
          loading={send.isPending}
          onPress={() => send.mutate({ p_deck: deck, p_key: card }, { onSuccess: (r) => r?.ok && setSent(true) })}
        />
      </View>
      {send.data?.code === 'rate' && <Text style={styles.muted}>{t('games.rate')}</Text>}

      {/* C3 ruh halimi tahmin et */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🔮 {t('games.guess.title')}</Text>
        {s.guess_today ? (
          <Text style={styles.text}>
            {s.guess_today.actual
              ? t(s.guess_today.actual === s.guess_today.guess ? 'games.guess.right' : 'games.guess.wrong', { actual: t(`games.mood.${s.guess_today.actual}`) })
              : t('games.guess.waiting', { guess: t(`games.mood.${s.guess_today.guess}`) })}
          </Text>
        ) : (
          <>
            <Text style={styles.muted}>{t('games.guess.sub')}</Text>
            <Moods value={pick} onPick={setPick} />
            <Button label={t('games.guess.send')} disabled={!pick} loading={guess.isPending} onPress={() => pick && guess.mutate({ p_guess: pick })} />
          </>
        )}
        {s.partner_guess_today && !s.partner_guess_today.actual && (
          <>
            <Text style={[styles.text, { marginTop: 8 }]}>{t('games.guess.yourTurn')}</Text>
            <Moods value={null} onPick={(m) => answer.mutate({ p_actual: m })} />
          </>
        )}
      </View>

      {/* Gelen kartlar */}
      {s.inbox.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>💌 {t('games.inbox')}</Text>
          {s.inbox.slice(0, 10).map((c) => (
            <View key={c.id} style={styles.inboxRow}>
              <Text style={styles.text}>“{t(`games.cards.${c.deck}.${c.card_key}`)}”</Text>
              <View style={styles.row}>
                <Text style={styles.muted}>{new Date(c.sent_at).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}</Text>
                <View style={{ flex: 1 }} />
                {REACTIONS.map((r) => (
                  <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={r.id} accessibilityState={{ selected: c.reaction === r.id }} aria-selected={c.reaction === r.id} onPress={() => react.mutate({ p_id: c.id, p_reaction: r.id })} style={[styles.react, c.reaction === r.id && styles.reactOn]}>
                    <Text>{r.emoji}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </View>
      )}
      {s.sent.some((c) => c.reaction) && (
        <Text style={styles.muted}>
          {t('games.lastReaction', { emoji: REACTIONS.find((r) => r.id === s.sent.find((c) => c.reaction)?.reaction)?.emoji ?? '' })}
        </Text>
      )}
      <LeaveLink />
    </>
  );
}

function Moods({ value, onPick }: { value: Mood | null; onPick: (m: Mood) => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.moods}>
      {MOODS.map((m) => (
        <Pressable key={m.id} accessibilityRole="radio" accessibilityState={{ selected: value === m.id }} aria-selected={value === m.id} onPress={() => onPick(m.id)} style={[styles.mood, value === m.id && styles.moodOn]}>
          <Text style={{ fontSize: 20 }}>{m.emoji}</Text>
          <Text style={styles.moodText}>{t(`games.mood.${m.id}`)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function LeaveLink() {
  const { t } = useTranslation();
  const out = useOptOut();
  return (
    <Pressable accessibilityRole="button" onPress={() => out.mutate({})} style={{ alignSelf: 'center', padding: 8 }}>
      <Text style={styles.leave}>{t('games.leave')}</Text>
    </Pressable>
  );
}

function Check({ on, onPress, label }: { on: boolean; onPress: () => void; label: string }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on} onPress={onPress} style={styles.check}>
      <Text style={styles.checkBox}>{on ? '☑︎' : '☐'}</Text>
      <Text style={[styles.text, { flex: 1 }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 12, paddingBottom: 40 },
  card: { backgroundColor: palette.white, borderRadius: 18, padding: 16, gap: 8 },
  big: { fontSize: 40, textAlign: 'center' },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
  text: { fontFamily: fonts.medium, fontSize: 14.5, lineHeight: 21, color: palette.ink700 },
  muted: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink500 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  checkBox: { fontSize: 20, color: palette.rose500 },
  tabs: { flexDirection: 'row', backgroundColor: palette.ink100, borderRadius: 12, padding: 3 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  tabOn: { backgroundColor: palette.white },
  tabText: { fontFamily: fonts.semibold, fontSize: 13, color: palette.ink600 },
  tabTextOn: { color: palette.ink800 },
  playCard: { backgroundColor: '#FDE9EC', borderRadius: 22, padding: 22, minHeight: 180, justifyContent: 'center', gap: 12 },
  deckLabel: { fontFamily: fonts.bold, fontSize: 12.5, letterSpacing: 1.2, color: palette.rose700 },
  cardText: { fontFamily: fonts.extrabold, fontSize: 17, lineHeight: 25, color: palette.ink800 },
  sentText: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.violet600 },
  moods: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  mood: { width: '31%', alignItems: 'center', paddingVertical: 8, borderRadius: 12, backgroundColor: palette.ink50 },
  moodOn: { backgroundColor: palette.rose100, borderWidth: 1.5, borderColor: palette.rose500 },
  moodText: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.ink700 },
  inboxRow: { gap: 6, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.line },
  react: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.ink50 },
  reactOn: { backgroundColor: palette.rose100 },
  leave: { fontFamily: fonts.semibold, fontSize: 13.5, color: palette.ink500, textDecorationLine: 'underline' },
});
