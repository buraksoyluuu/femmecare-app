import { Feather } from '@expo/vector-icons';
import * as Crypto from 'expo-crypto';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { track } from '@/features/analytics';

import { Luna } from '@/components/fc/Luna';
import { qk, useLogs, usePeriods, useProfile } from '@/features/cycle/api';
import { lookForPhase } from '@/components/fc/lunaSvg';
import { addDays, toISODate, type Mode } from '@/features/onboarding/model';
import { personalSuggestions, type SuggestCat } from '@/features/luna/suggest';
import { useMyLuna } from '@/features/rewards/useLunaLook';
import { heroFor } from '@/features/today/model';
import { LEGAL_VERSION, legalDoc } from '@/features/legal/docs';
import { supabase } from '@/lib/supabase';
import { useQueryClient } from '@tanstack/react-query';
import { remaining, useAskLuna, useClearLuna, useLunaMessages, useLunaPrompts, useLunaQuota, useLunaThreads } from '@/features/luna/api';
import { openPaywall } from '@/features/pro/paywall';
import { fonts, palette } from '@/theme/tokens';
import type { TrackingMode } from '@/types/database';

type SuggestInputMode = 'cycle' | 'ttc' | 'pregnancy' | 'perimenopause';

/** Luna sohbet (M/I/LQ). ⚕️ Genel bilgi verir, teşhis koymaz; kriz mesajına kotadan bağımsız güvenlik yanıtı döner. */
export default function LunaScreen() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'tr' ? 'tr' : 'en';
  const profile = useProfile();
  const mode = (profile.data?.mode ?? 'cycle') as TrackingMode;
  const [thread, setThread] = useState<string | null>(() => Crypto.randomUUID());
  const [historyOpen, setHistoryOpen] = useState(false);
  const threads = useLunaThreads();
  const messages = useLunaMessages(thread);
  const quota = useLunaQuota();
  const prompts = useLunaPrompts(locale, mode);
  const myLuna = useMyLuna();
  // LQ1: kişiye özel öneriler (faz, gecikme, gebelik haftası, son 2 günün kayıtları) — cihazda hesaplanır.
  const today = useMemo(() => new Date(), []);
  const periods = usePeriods(profile.data?.avg_period_length ?? 5);
  const recentLogs = useLogs(toISODate(addDays(today, -1)), toISODate(today));
  const hero = heroFor({
    mode: mode as Mode,
    periods: periods.data ?? [],
    profile: { cycleLength: profile.data?.avg_cycle_length ?? 28, periodLength: profile.data?.avg_period_length ?? 5, regularity: profile.data?.regularity ?? 'unsure' },
    pregnancyLmp: profile.data?.pregnancy_lmp ?? null,
    today,
  });
  const phase = 'phase' in hero ? hero.phase : null;
  const cycleDay = 'cycleDay' in hero ? hero.cycleDay : null;
  const suggestions = useMemo(() => {
    const recent = [...(recentLogs.data ?? [])].sort((a, b) => b.log_date.localeCompare(a.log_date)).flatMap((l) => Object.keys(l.entries ?? {}).filter((k) => !k.startsWith('m.')).concat(l.flow ? [l.flow] : []));
    const own = personalSuggestions({
      mode: mode as SuggestInputMode,
      phase,
      cycleDay,
      lateDays: hero.kind === 'late' ? hero.daysLate : null,
      pregWeek: hero.kind === 'pregnancy' ? hero.week : null,
      recent,
    }).map((s) => ({
      key: s.id,
      cat: s.cat,
      text: t(`luna.suggest.q.${s.q}`, { n: s.reasonVars?.n ?? '' }),
      reason: t(`luna.suggest.why.${s.reason}`, { n: s.reasonVars?.n ?? '', item: s.reasonVars?.item ? t(`log.item.${s.reasonVars.item}`, { defaultValue: '' }) : '' }),
    }));
    const server = (prompts.data ?? []).map((p) => ({ key: `srv-${p.id}`, cat: 'forYou' as SuggestCat, text: p.text, reason: t('luna.suggest.why.general') }));
    return [...own, ...server].filter((x, i, a) => a.findIndex((y) => y.text === x.text) === i);
  }, [recentLogs.data, mode, phase, cycleDay, hero, prompts.data, t]);
  const [cat, setCat] = useState<SuggestCat>('forYou');
  const shown = (cat === 'forYou' ? suggestions : suggestions.filter((s) => s.cat === cat)).slice(0, 4);
  const ask = useAskLuna();
  const clear = useClearLuna();
  const [text, setText] = useState('');
  const [pending, setPending] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  // Sunucu yanıtı kaydedemezse (saved=false) soru-cevap bu oturumda yine görünsün.
  const [unsaved, setUnsaved] = useState<{ id: number; role: 'user' | 'assistant'; content: string; safety: boolean }[]>([]);
  const list = useRef<FlatList>(null);
  // ⚖️ Luna ayrı açık rızayla çalışır (mesaj + döngü özeti yurt dışındaki yapay zekâ sağlayıcısına gider).
  const qc = useQueryClient();
  const needsConsent = profile.isSuccess && !profile.data?.luna_consent_at;
  const [consentBusy, setConsentBusy] = useState(false);
  const acceptConsent = async () => {
    setConsentBusy(true);
    const { error } = await supabase.rpc('set_luna_consent', { p_version: LEGAL_VERSION, p_accept: true });
    setConsentBusy(false);
    if (!error) await qc.invalidateQueries({ queryKey: qk.profile });
    else Alert.alert(t('common.error'));
  };
  const lunaDoc = legalDoc('luna', locale);

  const q = quota.data;
  const left = remaining(q);
  const max = q?.max_chars ?? 300;

  useEffect(() => {
    setTimeout(() => list.current?.scrollToEnd({ animated: true }), 50);
  }, [messages.data?.length, pending]);

  const send = (msg: string, template?: string) => {
    track('luna_ask');
    const m = msg.trim();
    if (!m) return;
    if (needsConsent) return;
    // Hazır sorular önbellekten (kota harcamadan) gelebilir: limit kontrolünü sunucu yapar.
    if (left === 0 && !template) return openPaywall('luna_limit');
    setErr(null);
    setPending(m);
    setText('');
    ask.mutate(
      { message: m, locale, thread_id: thread, template },
      {
        onSettled: () => setPending(null),
        onSuccess: (r) => {
          if (r.saved === false)
            setUnsaved((u) => [...u, { id: -100 - u.length * 2, role: 'user', content: m, safety: false }, { id: -101 - u.length * 2, role: 'assistant', content: r.reply, safety: !!r.safety }]);
        },
        onError: (e) => {
          const code = e.message;
          if (code === 'limit') openPaywall('luna_limit');
          else {
            setErr(t(`luna.error.${code}`, { defaultValue: t('luna.error.unavailable') }));
            setText(m);
          }
        },
      },
    );
  };

  const data = [...(messages.data ?? []), ...unsaved, ...(pending ? [{ id: -1, role: 'user' as const, content: pending, safety: false }] : [])];

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} hitSlop={12} onPress={() => router.back()}>
            <Feather name="x" size={20} color={palette.ink600} />
          </Pressable>
          <View style={styles.headerMid}>
            <Luna size={32} look={lookForPhase(phase, mode)} items={myLuna.items} color={myLuna.color} />
            <View>
              <Text style={styles.title}>Luna</Text>
              <Text style={styles.headerSub} numberOfLines={1}>
                {t('luna.headerSub')}
                {phase ? ` · ${t(`day.phase.${phase}`)}${cycleDay ? `, ${t('luna.dayN', { n: cycleDay })}` : ''}` : hero.kind === 'pregnancy' ? ` · ${t('luna.weekN', { n: hero.week })}` : ''}
              </Text>
            </View>
          </View>
          <View style={styles.headerMid}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('luna.history.title')} hitSlop={10} onPress={() => setHistoryOpen(true)}>
              <Feather name="clock" size={17} color={palette.ink500} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('luna.clear')}
              hitSlop={10}
              onPress={() =>
                Alert.alert(t('luna.clear'), t('luna.clearBody'), [
                  { text: t('common.cancel'), style: 'cancel' },
                  { text: t('luna.clear'), style: 'destructive', onPress: () => clear.mutate(thread, { onSuccess: () => setThread(Crypto.randomUUID()) }) },
                ])
              }
            >
              <Feather name="trash-2" size={17} color={palette.ink500} />
            </Pressable>
          </View>
        </View>
        <Text style={styles.disclaimer}>⚕️ {t('luna.disclaimer')}</Text>

        <FlatList
          ref={list}
          data={data}
          keyExtractor={(m) => String(m.id)}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            messages.isLoading ? (
              <ActivityIndicator color={palette.violet600} />
            ) : (
              <View style={styles.hello}>
                <Luna size={84} look={lookForPhase(phase, mode)} items={myLuna.items} color={myLuna.color} />
                <Text style={styles.helloTitle}>{t('luna.hello', { name: profile.data?.display_name ? ` ${profile.data.display_name}` : '' })}</Text>
                <Text style={styles.helloBody}>{t('luna.helloBody')}</Text>
              </View>
            )
          }
          renderItem={({ item }) => (
            <View style={[styles.bubble, item.role === 'user' ? styles.mine : styles.theirs, item.safety && item.role === 'assistant' && styles.safety]}>
              <Text style={[styles.bubbleText, item.role === 'user' && styles.mineText]}>{item.role === 'user' ? item.content : plain(item.content)}</Text>
            </View>
          )}
          ListFooterComponent={pending ? <Text style={styles.typing}>{t('luna.typing')}</Text> : undefined}
        />

        {!pending && shown.length > 0 && (
          data.length === 0 ? (
            <View style={styles.suggestWrap}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cats}>
                {(['forYou', 'pain', 'mood', 'nutrition'] as SuggestCat[]).map((c) => (
                  <Pressable key={c} accessibilityRole="tab" accessibilityState={{ selected: cat === c }} aria-selected={cat === c} onPress={() => setCat(c)} style={[styles.cat, cat === c && styles.catOn]}>
                    <Text style={[styles.catText, cat === c && styles.catTextOn]}>{t(`luna.suggest.cat.${c}`)}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              {shown.map((p) => (
                <Pressable
                  key={p.key}
                  accessibilityRole="button"
                  style={styles.card}
                  onPress={() => {
                    track('luna_suggestion', { source: p.key.startsWith('srv-') ? 'server' : 'personal', kind: p.cat });
                    send(p.text, p.key);
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardWhy} numberOfLines={1}>{p.reason}</Text>
                    <Text style={styles.cardQ} numberOfLines={2}>{p.text}</Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={palette.violet600} />
                </Pressable>
              ))}
            </View>
          ) : (
            // Madde 16: cevap sonrası 2–3 takip sorusu, içerik yüksekliğinde çipler (önceden dikey uzayıp boş kutu oluyordu).
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.prompts}>
              {suggestions
                .filter((p) => !data.some((m) => m.role === 'user' && m.content === p.text))
                .slice(0, 3)
                .map((p) => (
                  <Pressable key={p.key} accessibilityRole="button" style={styles.prompt} onPress={() => send(p.text, p.key)}>
                    <Text style={styles.promptText} numberOfLines={2}>{p.text}</Text>
                  </Pressable>
                ))}
            </ScrollView>
          )
        )}

        <View style={styles.composer}>
          <View style={styles.quotaRow}>
            <Text style={styles.quota}>
              {q?.pro ? `✨ ${t('luna.unlimited')}` : left != null ? t('luna.left', { n: left }) : ''}
            </Text>
            <Text style={[styles.quota, text.length > max && { color: palette.red600 }]}>
              {text.length}/{max}
            </Text>
          </View>
          {err && <Text style={styles.err}>{err}</Text>}
          <View style={styles.row}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder={t('luna.placeholder')}
              placeholderTextColor={palette.ink500}
              style={styles.input}
              multiline
              maxLength={max + 50}
              accessibilityLabel={t('luna.placeholder')}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('community.send')}
              onPress={() => send(text)}
              disabled={!text.trim() || text.length > max || !!pending}
              style={[styles.send, (!text.trim() || text.length > max || !!pending) && { opacity: 0.4 }]}
            >
              <Feather name="arrow-up" size={18} color={palette.white} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
      {/* L7 sohbet geçmişi */}
      <Modal visible={historyOpen} animationType="slide" onRequestClose={() => setHistoryOpen(false)}>
        <SafeAreaView style={styles.screen}>
          <View style={styles.header}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} hitSlop={12} onPress={() => setHistoryOpen(false)}>
              <Feather name="x" size={20} color={palette.ink600} />
            </Pressable>
            <Text style={styles.title}>{t('luna.history.title')}</Text>
            <View style={{ width: 20 }} />
          </View>
          <FlatList
            data={threads.data ?? []}
            keyExtractor={(x) => x.id ?? 'legacy'}
            contentContainerStyle={styles.list}
            ListEmptyComponent={<Text style={styles.disclaimer}>{t('luna.history.empty')}</Text>}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                onPress={() => { setThread(item.id); setHistoryOpen(false); }}
                onLongPress={() =>
                  Alert.alert(t('luna.clear'), item.title, [
                    { text: t('common.cancel'), style: 'cancel' },
                    { text: t('luna.clear'), style: 'destructive', onPress: () => clear.mutate(item.id, { onSuccess: () => void threads.refetch() }) },
                  ])
                }
                style={[styles.threadRow, item.id === thread && styles.threadOn]}
              >
                <Text style={styles.threadTitle} numberOfLines={1}>{item.title || t('luna.history.untitled')}</Text>
                <Text style={styles.threadPreview} numberOfLines={1}>{item.preview}</Text>
                <Text style={styles.threadTime}>{new Date(item.at).toLocaleDateString(i18n.language === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'short' })}</Text>
              </Pressable>
            )}
            ListFooterComponent={<Text style={styles.disclaimer}>{t('luna.history.note')}</Text>}
          />
          <Pressable accessibilityRole="button" style={styles.newChat} onPress={() => { setThread(Crypto.randomUUID()); setHistoryOpen(false); }}>
            <Text style={styles.newChatText}>+ {t('luna.history.new')}</Text>
          </Pressable>
        </SafeAreaView>
      </Modal>
      {needsConsent && lunaDoc && (
        <Modal visible transparent animationType="slide" onRequestClose={() => router.back()}>
          <View style={styles.consentScrim}>
            <View style={styles.consentSheet} accessibilityViewIsModal>
              <Text style={styles.consentTitle} accessibilityRole="header">
                🌙 {lunaDoc.title}
              </Text>
              {lunaDoc.sections[0].p.map((x) => (
                <Text key={x} style={styles.consentText}>
                  {x}
                </Text>
              ))}
              <Pressable accessibilityRole="button" onPress={acceptConsent} disabled={consentBusy} style={styles.consentYes}>
                <Text style={styles.consentYesText}>{consentBusy ? '…' : t('luna.consent.accept')}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.consentNo}>
                <Text style={styles.consentNoText}>{t('luna.consent.decline')}</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  consentScrim: { flex: 1, backgroundColor: 'rgba(15,18,30,0.45)', justifyContent: 'flex-end' },
  consentSheet: { backgroundColor: palette.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, gap: 10 },
  consentTitle: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.ink800 },
  consentText: { fontFamily: fonts.medium, fontSize: 14.5, lineHeight: 21, color: palette.ink600 },
  consentYes: { height: 48, borderRadius: 24, backgroundColor: palette.rose500, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  consentYesText: { fontFamily: fonts.bold, fontSize: 15, color: palette.white },
  consentNo: { height: 44, alignItems: 'center', justifyContent: 'center' },
  consentNoText: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink600 },
  threadRow: { backgroundColor: palette.white, borderRadius: 14, padding: 12, gap: 2, borderWidth: 1, borderColor: palette.line },
  threadOn: { borderColor: palette.violet600 },
  threadTitle: { fontFamily: fonts.bold, fontSize: 15, color: palette.ink800 },
  threadPreview: { fontFamily: fonts.medium, fontSize: 13.5, color: palette.ink600 },
  threadTime: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500 },
  newChat: { margin: 16, height: 48, borderRadius: 14, backgroundColor: palette.violet600, alignItems: 'center', justifyContent: 'center' },
  newChatText: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.white },
  screen: { flex: 1, backgroundColor: palette.sand },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: palette.white },
  headerMid: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontFamily: fonts.extrabold, fontSize: 16, color: palette.ink800 },
  disclaimer: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500, textAlign: 'center', paddingVertical: 6, paddingHorizontal: 20, backgroundColor: palette.violet50 },
  list: { padding: 15, gap: 8, flexGrow: 1 },
  hello: { alignItems: 'center', gap: 10, marginTop: 40, paddingHorizontal: 20 },
  helloTitle: { fontFamily: fonts.extrabold, fontSize: 17, color: palette.ink800, textAlign: 'center' },
  helloBody: { fontFamily: fonts.medium, fontSize: 14.5, color: palette.ink600, textAlign: 'center', lineHeight: 21 },
  bubble: { maxWidth: '84%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  mine: { alignSelf: 'flex-end', backgroundColor: palette.violet600, borderBottomRightRadius: 6 },
  theirs: { alignSelf: 'flex-start', backgroundColor: palette.white, borderBottomLeftRadius: 6 },
  safety: { backgroundColor: palette.rose100 },
  bubbleText: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22, color: palette.ink800 },
  mineText: { color: palette.white },
  typing: { fontFamily: fonts.medium, fontSize: 13.5, color: palette.ink500, marginTop: 4 },
  prompts: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 15, paddingBottom: 8 },
  headerSub: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink600, maxWidth: 220 },
  suggestWrap: { paddingHorizontal: 15, paddingBottom: 8, gap: 8 },
  cats: { gap: 8, paddingBottom: 2 },
  cat: { paddingHorizontal: 14, height: 36, borderRadius: 18, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line, alignItems: 'center', justifyContent: 'center' },
  catOn: { backgroundColor: palette.rose500, borderColor: palette.rose500 },
  catText: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink700 },
  catTextOn: { color: palette.white },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: palette.white, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: palette.line },
  cardWhy: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.violet600, marginBottom: 2 },
  cardQ: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: palette.ink800 },
  prompt: { maxWidth: 260, alignSelf: 'flex-start', backgroundColor: palette.white, borderRadius: 16, borderWidth: 1, borderColor: palette.violet100, paddingHorizontal: 12, paddingVertical: 8 },
  promptText: { fontFamily: fonts.semibold, fontSize: 13.5, color: palette.violet600 },
  composer: { backgroundColor: palette.white, padding: 10, gap: 6, borderTopWidth: 1, borderTopColor: palette.line },
  quotaRow: { flexDirection: 'row', justifyContent: 'space-between' },
  quota: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.ink500 },
  err: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.red600 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  input: { flex: 1, minHeight: 42, maxHeight: 120, backgroundColor: palette.sand, borderRadius: 21, paddingHorizontal: 14, paddingVertical: 11, fontFamily: fonts.medium, fontSize: 15, color: palette.ink800 },
  send: { width: 42, height: 42, borderRadius: 21, backgroundColor: palette.violet600, alignItems: 'center', justifyContent: 'center' },
});

/** Model markdown döndürürse ham yıldız/diyez görünmesin. */
function plain(s: string) {
  return s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#{1,6}\s*/gm, '').replace(/^\s*[-*]\s+/gm, '• ');
}
