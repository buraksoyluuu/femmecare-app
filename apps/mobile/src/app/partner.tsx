import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, Redirect } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Modal, Pressable, ScrollView, Share, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { features } from '@/config/features';
import { Dialog } from '@/features/cycle/components';
import { Luna } from '@/components/fc/Luna';
import { lookForPhase } from '@/components/fc/lunaSvg';
import { Button } from '@/components/fc/Button';
import { cycleDayInfo } from '@/features/cycle/calendar';
import { usePeriods, useProfile } from '@/features/cycle/api';
import { PREGNANCY_DAYS, toISODate } from '@/features/onboarding/model';
import { partnerSummary, useAcceptInvite, useCreateInvite, usePartner, useSetShare, useUnlink } from '@/features/partner/api';
import { useEntitlements, useIsAccount } from '@/features/platform/api';
import { openAccountGate } from '@/lib/gate';
import { WEEKS } from '@/features/tools/pregnancy';
import { fonts, palette } from '@/theme/tokens';
import { FruitArt } from '@/features/tools/FruitArt';

/** Partner bağlantısı: davet kodu, paylaşım ayarları, tek abonelik iki kişi. Cinsel sağlık kayıtları asla paylaşılmaz. */
/** Partner özelliği kapalıyken (varsayılan) derin bağlantı/bildirimle gelinse de ana sayfaya döner. */
export default function PartnerScreenGate() {
  if (!features.partner) return <Redirect href="/" />;
  return <PartnerScreen />;
}

function PartnerScreen() {
  const { t } = useTranslation();
  const account = useIsAccount();
  const partner = usePartner(account);
  const ent = useEntitlements();
  const create = useCreateInvite();
  const accept = useAcceptInvite();
  const share = useSetShare();
  const unlink = useUnlink();
  const [code, setCode] = useState('');
  const [invite, setInvite] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [ageGate, setAgeGate] = useState(false);
  const me = useProfile();
  const myPeriods = usePeriods(me.data?.avg_period_length ?? 5);
  const myPhase = cycleDayInfo(toISODate(new Date()), myPeriods.data ?? [], me.data?.avg_cycle_length ?? 28)?.phase ?? null;
  const p = partner.data;
  const sum = partnerSummary(p);

  const makeInvite = () =>
    create.mutate(undefined, {
      onSuccess: (r) => (r.ok ? setInvite(r.code) : setErr(t(`partner.err.${r.code}`))),
      onError: () => setErr(t('community.error')),
    });

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Feather name="chevron-left" size={22} color={palette.ink700} onPress={() => router.back()} accessibilityLabel={t('common.back')} />
        <Text style={styles.title}>{t('partner.title')}</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {!account ? (
          <View style={styles.card}>
            <Text style={styles.big}>💞</Text>
            <Text style={styles.cardTitle}>{t('partner.intro')}</Text>
            <Text style={styles.text}>{t('partner.introBody')}</Text>
            <Button label={t('community.createAccount')} onPress={() => openAccountGate('partner')} />
          </View>
        ) : p ? (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                {p.avatar ?? '💗'} {p.name ?? t('partner.yourPartner')}
              </Text>
              {sum?.kind === 'pregnancy' && <PartnerWeekCard week={sum.week} />}
              {sum?.kind === 'cycle' && (
                <Text style={styles.text}>
                  {sum.inPeriod
                    ? t('partner.inPeriod')
                    : sum.daysToPeriod != null
                      ? t(sum.range ? 'partner.daysToPeriodRange' : 'partner.daysToPeriod', { count: sum.daysToPeriod })
                      : ''}
                  {sum.phase ? ` · ${t(`day.phase.${sum.phase}`)}` : ''}
                </Text>
              )}
              {!p.shares.cycle && <Text style={styles.muted}>{t('partner.notSharingCycle')}</Text>}
              {p.recent?.length ? (
                <Text style={styles.text}>
                  {t('partner.recent')}: {Object.keys(p.recent[0].entries).map((k) => t(`log.item.${k}`)).join(', ') || '—'}
                </Text>
              ) : null}
              {/* B-51: partner tarafında Luna — eşinin fazına göre giyinir ve sana ipucu verir. */}
              <View style={styles.lunaRow}>
                <Luna size={64} look={sum?.kind === 'pregnancy' ? 'pregnancy' : lookForPhase(sum?.kind === 'cycle' ? sum.phase ?? null : null)} />
                <View style={styles.lunaBubble}>
                  <Text style={styles.lunaName}>{t('partner.lunaFor')}</Text>
                  <Text style={styles.text}>{t(`partner.tips.${sum?.kind === 'cycle' ? sum.phase ?? 'none' : sum?.kind ?? 'none'}`, { defaultValue: t('partner.tips.none') })}</Text>
                </View>
              </View>
            </View>
            {/* Madde 7: +18 alan ikincil bağlantı; varsayılan gizli, yaş onayıyla açılır. */}
            <Pressable accessibilityRole="link" onPress={() => setAgeGate(true)} style={styles.gamesLink}>
              <Text style={styles.gamesLinkText}>🎲 {t('games.entry')} ›</Text>
            </Pressable>
            <Dialog
              visible={ageGate}
              icon="🔞"
              iconBg="#FDE9EC"
              title={t('games.ageTitle')}
              body={t('games.ageBody')}
              actions={[
                { label: t('games.ageYes'), kind: 'primary', onPress: () => { setAgeGate(false); router.push('/partner-games'); } },
                { label: t('common.cancel'), kind: 'ghost', onPress: () => setAgeGate(false) },
              ]}
            />
            {ent.data?.pro && <Text style={styles.pro}>✨ {ent.data.own ? t('partner.proShared') : t('partner.proFromPartner')}</Text>}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t('partner.whatIShare')}</Text>
              {(['cycle', 'mood', 'symptoms'] as const).map((k) => (
                <View key={k} style={styles.row}>
                  <Text style={styles.text}>{t(`partner.share.${k}`)}</Text>
                  <Switch value={p.my_share[k]} onValueChange={(v) => share.mutate({ ...p.my_share, [k]: v })} />
                </View>
              ))}
              <Text style={styles.muted}>🔒 {t('partner.neverShared')}</Text>
              <Button kind="ghost" label={`👀 ${t('partner.preview.open')}`} onPress={() => setPreview(true)} />
            </View>
            <Button
              label={t('partner.unlink')}
              kind="danger"
              onPress={() =>
                Alert.alert(t('partner.unlink'), t('partner.unlinkBody'), [
                  { text: t('common.cancel'), style: 'cancel' },
                  { text: t('partner.unlink'), style: 'destructive', onPress: () => unlink.mutate() },
                ])
              }
            />
          </>
        ) : (
          <>
            <View style={styles.card}>
              <Text style={styles.big}>💞</Text>
              <Text style={styles.cardTitle}>{t('partner.intro')}</Text>
              <Text style={styles.text}>{t('partner.introBody')}</Text>
              {invite ? (
                <>
                  <Text style={styles.code} selectable accessibilityLabel={invite.split('').join(' ')}>
                    {invite}
                  </Text>
                  <Text style={styles.muted}>{t('partner.codeValid')}</Text>
                  <Button label={t('partner.shareCode')} onPress={() => Share.share({ message: t('partner.shareMessage', { code: invite }) })} />
                </>
              ) : (
                <Button label={t('partner.createCode')} onPress={makeInvite} loading={create.isPending} />
              )}
              <Button kind="ghost" label={`👀 ${t('partner.preview.open')}`} onPress={() => setPreview(true)} />
            </View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t('partner.haveCode')}</Text>
              <TextInput
                value={code}
                onChangeText={(v) => setCode(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
                placeholder="ABC234"
                placeholderTextColor={palette.ink500}
                autoCapitalize="characters"
                style={styles.input}
                accessibilityLabel={t('partner.haveCode')}
              />
              <Button
                label={t('partner.connect')}
                kind="dark"
                disabled={code.length !== 6}
                loading={accept.isPending}
                onPress={() => accept.mutate(code, { onSuccess: (r) => !r.ok && setErr(t(`partner.err.${r.code}`)) })}
              />
            </View>
            {err && <Text style={styles.err}>{err}</Text>}
          </>
        )}
      </ScrollView>
      {/* 11 Partnerin telefon ekranı önizlemesi */}
      <Modal visible={preview} transparent animationType="slide" onRequestClose={() => setPreview(false)}>
        <Pressable style={styles.backdrop} onPress={() => setPreview(false)} />
        <View style={styles.sheet}>
          <Text style={styles.cardTitle}>{t('partner.preview.title')}</Text>
          <View style={styles.phone}>
            <Text style={styles.phoneKicker}>FemmeCare Pair · {t('partner.preview.side')}</Text>
            <Text style={styles.phoneTitle}>
              {myPhase && (p?.my_share.cycle ?? true) ? t('partner.preview.phase', { phase: t(`day.phase.${myPhase}`) }) : t('partner.preview.noCycle')}
            </Text>
            <View style={styles.lunaRow}>
              <Luna size={52} look={lookForPhase(myPhase)} />
              <View style={styles.lunaBubble}>
                <Text style={styles.lunaName}>{t('partner.lunaFor')}</Text>
                <Text style={styles.text}>{t(`partner.tips.${myPhase ?? 'none'}`, { defaultValue: t('partner.tips.none') })}</Text>
              </View>
            </View>
            <Text style={styles.phoneKicker}>{t('partner.preview.gestures')}</Text>
            <Text style={styles.text}>{t('partner.preview.gestureList')}</Text>
          </View>
          <Text style={styles.muted}>🔒 {t('partner.neverShared')}</Text>
          <Button label={t('common.close')} onPress={() => setPreview(false)} />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  lunaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  lunaBubble: { flex: 1, backgroundColor: palette.violet50, borderRadius: 16, padding: 12, gap: 2 },
  lunaName: { fontFamily: fonts.extrabold, fontSize: 12.5, color: palette.violet600 },
  gamesLink: { alignSelf: 'center', paddingVertical: 10 },
  gamesLinkText: { fontFamily: fonts.semibold, fontSize: 13.5, color: palette.ink700, textDecorationLine: 'underline' },
  games: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FDE9EC', borderRadius: 18, padding: 14 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: palette.white, padding: 20, gap: 12, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingBottom: 34 },
  phone: { backgroundColor: palette.ink50, borderRadius: 24, padding: 18, gap: 8, borderWidth: 6, borderColor: palette.ink800 },
  phoneKicker: { fontFamily: fonts.bold, fontSize: 12.5, letterSpacing: 0.8, color: palette.violet600, textTransform: 'uppercase' },
  phoneTitle: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
  screen: { flex: 1, backgroundColor: palette.sand },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, backgroundColor: palette.white },
  title: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
  body: { padding: 15, gap: 12 },
  card: { backgroundColor: palette.white, borderRadius: 18, padding: 16, gap: 10 },
  big: { fontSize: 36, textAlign: 'center' },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
  text: { fontFamily: fonts.medium, fontSize: 14.5, lineHeight: 21, color: palette.ink700, flexShrink: 1 },
  muted: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500 },
  tip: { fontFamily: fonts.semibold, fontSize: 13.5, color: palette.violet600, backgroundColor: palette.violet50, borderRadius: 12, padding: 10 },
  pro: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.violet600, textAlign: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  code: { fontFamily: fonts.extrabold, fontSize: 32, letterSpacing: 6, textAlign: 'center', color: palette.rose700 },
  input: { backgroundColor: palette.sand, borderRadius: 14, height: 50, fontFamily: fonts.extrabold, fontSize: 22, letterSpacing: 6, textAlign: 'center', color: palette.ink800 },
  err: { fontFamily: fonts.semibold, fontSize: 13.5, color: palette.red600, textAlign: 'center' },
});

/** FR5 partner uygulamasında hafta kartı (izin "Gebelik haftası" açıksa görünür). ⚕️ */
function PartnerWeekCard({ week }: { week: number }) {
  const { t } = useTranslation();
  const w = Math.min(40, Math.max(4, week));
  const card = WEEKS[w];
  const left = Math.max(0, PREGNANCY_DAYS - week * 7);
  return (
    <LinearGradient colors={['#8B5CF6', '#4C1D95']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={weekStyles.card}>
      <View style={weekStyles.circle}>
        <FruitArt fruit={card.fruit} emoji={card.emoji} size={46} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={weekStyles.kicker}>{t('partner.weekKicker')}</Text>
        <Text style={weekStyles.title}>{t('partner.weekSize', { fruit: t(`tools.fruit.${card.fruit}`) })}</Text>
        <Text style={weekStyles.sub}>{t('partner.weekSub', { w: week, n: left })}</Text>
      </View>
    </LinearGradient>
  );
}

const weekStyles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 24, padding: 16, marginVertical: 4 },
  circle: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  kicker: { fontFamily: fonts.semibold, fontSize: 12.5, color: 'rgba(255,255,255,0.85)' },
  title: { fontFamily: fonts.extrabold, fontSize: 14, color: '#FFFFFF', marginTop: 2 },
  sub: { fontFamily: fonts.medium, fontSize: 12.5, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
});
