import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, Share, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { partnerSummary, useAcceptInvite, useCreateInvite, usePartner, useSetShare, useUnlink } from '@/features/partner/api';
import { useEntitlements, useIsAccount } from '@/features/platform/api';
import { openAccountGate } from '@/lib/gate';
import { fonts, palette } from '@/theme/tokens';

/** Partner bağlantısı: davet kodu, paylaşım ayarları, tek abonelik iki kişi. Cinsel sağlık kayıtları asla paylaşılmaz. */
export default function PartnerScreen() {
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
              {sum?.kind === 'pregnancy' && <Text style={styles.text}>{t('partner.pregnancyWeek', { n: sum.week })}</Text>}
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
              <Text style={styles.tip}>💡 {t(`partner.tips.${sum?.kind === 'cycle' ? sum.phase ?? 'none' : sum?.kind ?? 'none'}`, { defaultValue: t('partner.tips.none') })}</Text>
            </View>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, backgroundColor: palette.white },
  title: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
  body: { padding: 15, gap: 12 },
  card: { backgroundColor: palette.white, borderRadius: 18, padding: 16, gap: 10 },
  big: { fontSize: 36, textAlign: 'center' },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
  text: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 19, color: palette.ink700, flexShrink: 1 },
  muted: { fontFamily: fonts.medium, fontSize: 11, color: palette.ink500 },
  tip: { fontFamily: fonts.semibold, fontSize: 12, color: palette.violet600, backgroundColor: palette.violet50, borderRadius: 12, padding: 10 },
  pro: { fontFamily: fonts.bold, fontSize: 12, color: palette.violet600, textAlign: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  code: { fontFamily: fonts.extrabold, fontSize: 32, letterSpacing: 6, textAlign: 'center', color: palette.rose700 },
  input: { backgroundColor: palette.sand, borderRadius: 14, height: 50, fontFamily: fonts.extrabold, fontSize: 22, letterSpacing: 6, textAlign: 'center', color: palette.ink800 },
  err: { fontFamily: fonts.semibold, fontSize: 12, color: palette.red600, textAlign: 'center' },
});
