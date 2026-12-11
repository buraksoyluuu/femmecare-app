import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { looksLikePII, REPORT_REASONS, useBlockAuthor, useCommunityStatus, useCreateReply, useDeleteContent, usePost, useReport, useToggleLike } from '@/features/community/api';
import { AuthorLine, EmergencySheet, handleWriteError, SafetySheet } from '@/features/community/ui';
import { useIsAccount } from '@/features/platform/api';
import { openAccountGate } from '@/lib/gate';
import { fonts, palette } from '@/theme/tokens';

/** C2 gönderi detayı · C4 yanıt · C8 şikâyet · CS3 yeni üye bandı. */
export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const post = usePost(id);
  const account = useIsAccount();
  const status = useCommunityStatus(account);
  const reply = useCreateReply(id);
  const like = useToggleLike(id);
  const del = useDeleteContent(id);
  const block = useBlockAuthor();
  const [text, setText] = useState('');
  const [anon, setAnon] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [report, setReport] = useState<{ type: 'post' | 'reply'; id: string } | null>(null);
  const [safety, setSafety] = useState(false);
  const [emergency, setEmergency] = useState(false);

  const p = post.data;
  const send = () => {
    if (!account) return openAccountGate('community');
    if (status.data && !status.data.rules_accepted && status.data.level < 9) return router.push('/community/rules');
    setErr(null);
    reply.mutate(
      { body: text.trim(), anonymous: anon },
      {
        onSuccess: (r) => {
          if (!r.ok) return setErr(handleWriteError(r, t));
          setText('');
          if (r.code === 'crisis') return setSafety(true);
          if (r.code === 'emergency') setEmergency(true);
          if (r.status !== 'published') setInfo(t(r.code === 'medical_name' ? 'community.done.medicalBody' : 'community.done.pendingBody'));
        },
        onError: () => setErr(t('community.error')),
      },
    );
  };

  const confirmDelete = (type: 'post' | 'reply', targetId: string) =>
    Alert.alert(t('community.deleteTitle'), t('community.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('community.delete'),
        style: 'destructive',
        onPress: () => del.mutate({ type, id: targetId }, { onSuccess: () => type === 'post' && router.back() }),
      },
    ]);

  const confirmBlock = (type: 'post' | 'reply', targetId: string) => {
    if (!account) return openAccountGate('community');
    Alert.alert(t('community.blockTitle'), t('community.blockBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('community.block'),
        style: 'destructive',
        onPress: () =>
          block.mutate(
            { type, id: targetId },
            {
              onSuccess: () => {
                Alert.alert(t('community.blockedTitle'), t('community.blockedBody'));
                if (type === 'post') router.back();
              },
              onError: () => Alert.alert(t('community.error')),
            },
          ),
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} hitSlop={12} onPress={() => router.back()}>
            <Feather name="chevron-left" size={22} color={palette.ink700} />
          </Pressable>
          <Text style={styles.title}>{t('community.post')}</Text>
          <View style={{ width: 22 }} />
        </View>
        {post.isLoading ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={palette.violet600} />
        ) : !p ? (
          <Text style={styles.empty}>{t('community.notFound')}</Text>
        ) : (
          <ScrollView contentContainerStyle={styles.body}>
            <View style={styles.card}>
              {p.deleted ? (
                <Text style={styles.deleted}>{t('community.postDeleted')}</Text>
              ) : (
                <>
                  <AuthorLine author={p.author} createdAt={p.created_at} />
                  {p.status !== 'published' && <Text style={styles.pending}>⏳ {t('community.inReview')}</Text>}
                  <Text style={styles.postBody}>{p.body}</Text>
                </>
              )}
              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: p.liked }} aria-selected={p.liked}
                  onPress={() => (account ? like.mutate() : openAccountGate('community'))}
                  style={styles.action}
                  disabled={p.deleted}
                >
                  <Feather name="heart" size={15} color={p.liked ? palette.rose500 : palette.ink500} />
                  <Text style={styles.actionText}>{p.like_count}</Text>
                </Pressable>
                <View style={styles.action}>
                  <Feather name="message-circle" size={15} color={palette.ink500} />
                  <Text style={styles.actionText}>{p.reply_count}</Text>
                </View>
                <View style={{ flex: 1 }} />
                {!p.deleted && (p.mine ? (
                  <Text style={styles.link} onPress={() => confirmDelete('post', p.id)}>{t('community.delete')}</Text>
                ) : (
                  <>
                    <Text style={styles.link} onPress={() => setReport({ type: 'post', id: p.id })}>{t('community.report')}</Text>
                    {/* Ekip örnek gönderilerinde engelleme anlamsız: yalnızca şikâyet. */}
                    {!(p.author && !p.author.anonymous && p.author.sample) && <Text style={styles.link} onPress={() => confirmBlock('post', p.id)}>{t('community.block')}</Text>}
                  </>
                ))}
              </View>
            </View>

            {p.replies.map((r) => (
              <View key={r.id} style={styles.reply}>
                <AuthorLine author={r.author} createdAt={r.created_at} />
                {r.status !== 'published' && <Text style={styles.pending}>⏳ {t('community.inReview')}</Text>}
                <Text style={styles.replyBody}>{r.body}</Text>
                <View style={styles.replyActions}>
                  <Text style={styles.linkSmall} onPress={() => (r.mine ? confirmDelete('reply', r.id) : setReport({ type: 'reply', id: r.id }))}>
                    {r.mine ? t('community.delete') : t('community.report')}
                  </Text>
                  {!r.mine && !(r.author && !r.author.anonymous && r.author.sample) && (
                    <Text style={styles.linkSmall} onPress={() => confirmBlock('reply', r.id)}>
                      {t('community.block')}
                    </Text>
                  )}
                </View>
              </View>
            ))}
            {info && <Text style={styles.info}>⏳ {info}</Text>}
          </ScrollView>
        )}

        {p && !p.deleted && p.status === 'published' && (
          <View style={styles.composer}>
            {status.data && status.data.level === 1 && status.data.approved_count < 3 && (
              <Text style={styles.band}>🌱 {t('community.newMember.band', { n: 3 - status.data.approved_count })}</Text>
            )}
            <View style={styles.composerRow}>
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder={account ? t('community.replyPlaceholder') : t('community.replyGuest')}
                placeholderTextColor={palette.ink500}
                style={styles.input}
                multiline
                maxLength={1000}
                onFocus={() => !account && openAccountGate('community')}
                accessibilityLabel={t('community.replyPlaceholder')}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('community.send')}
                onPress={send}
                disabled={text.trim().length < 2 || reply.isPending || looksLikePII(text)}
                style={[styles.send, (text.trim().length < 2 || looksLikePII(text)) && { opacity: 0.4 }]}
              >
                <Feather name="send" size={16} color={palette.white} />
              </Pressable>
            </View>
            <View style={styles.composerMeta}>
              <Text style={styles.linkSmall} onPress={() => setAnon((a) => !a)}>
                {anon ? '☑' : '☐'} {t('community.postAnonymously')}
              </Text>
              {looksLikePII(text) && <Text style={styles.err}>🔒 {t('community.gate.pii')}</Text>}
              {err && <Text style={styles.err}>{err}</Text>}
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
      <ReportSheet target={report} onClose={() => setReport(null)} />
      <SafetySheet visible={safety} onClose={() => setSafety(false)} />
      <EmergencySheet visible={emergency} onClose={() => setEmergency(false)} />
    </SafeAreaView>
  );
}

/** C8 şikâyet. */
function ReportSheet({ target, onClose }: { target: { type: 'post' | 'reply'; id: string } | null; onClose: () => void }) {
  const { t } = useTranslation();
  const report = useReport();
  const [reason, setReason] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  if (!target) return null;
  const close = () => {
    setReason(null);
    setSent(false);
    onClose();
  };
  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <View style={styles.scrim}>
        <View style={styles.sheet}>
          {sent ? (
            <>
              <Text style={styles.sheetTitle}>✓ {t('community.reportSent')}</Text>
              <Text style={styles.sheetBody}>{t('community.reportSentBody')}</Text>
              {reason === 'self_harm' && <Text style={styles.sheetBody}>💜 {t('community.reportSelfHarm')}</Text>}
              <Button label={t('common.done')} onPress={close} />
            </>
          ) : (
            <>
              <Text style={styles.sheetTitle}>{t('community.reportTitle')}</Text>
              {REPORT_REASONS.map((r) => (
                <Pressable key={r} accessibilityRole="radio" accessibilityState={{ selected: reason === r }} aria-selected={reason === r} onPress={() => setReason(r)} style={[styles.reason, reason === r && styles.reasonOn]}>
                  <Text style={styles.reasonText}>{t(`community.reasons.${r}`)}</Text>
                </Pressable>
              ))}
              <Button
                label={t('community.report')}
                disabled={!reason}
                loading={report.isPending}
                onPress={() => reason && report.mutate({ ...target, reason }, { onSuccess: () => setSent(true) })}
              />
              <Button label={t('common.cancel')} kind="ghost" onPress={close} />
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, backgroundColor: palette.white },
  title: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
  body: { padding: 15, gap: 10, paddingBottom: 30 },
  empty: { fontFamily: fonts.medium, fontSize: 14.5, color: palette.ink500, textAlign: 'center', marginTop: 40 },
  card: { backgroundColor: palette.white, borderRadius: 18, padding: 14, gap: 10 },
  deleted: { fontFamily: fonts.semibold, fontSize: 14.5, color: palette.ink500, fontStyle: 'italic' },
  pending: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.violet600 },
  postBody: { fontFamily: fonts.medium, fontSize: 14.5, lineHeight: 22, color: palette.ink800 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap' },
  action: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actionText: { fontFamily: fonts.semibold, fontSize: 13.5, color: palette.ink600 },
  link: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.ink600, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: palette.ink100, overflow: 'hidden' },
  linkSmall: { fontFamily: fonts.bold, fontSize: 13, color: palette.ink600, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 9, backgroundColor: palette.ink100, overflow: 'hidden' },
  reply: { backgroundColor: palette.white, borderRadius: 14, padding: 12, gap: 6, marginLeft: 12 },
  replyActions: { flexDirection: 'row', gap: 14 },
  replyBody: { fontFamily: fonts.medium, fontSize: 14.5, lineHeight: 21, color: palette.ink800 },
  info: { fontFamily: fonts.medium, fontSize: 13, color: palette.violet600, textAlign: 'center' },
  composer: { backgroundColor: palette.white, padding: 10, gap: 6, borderTopWidth: 1, borderTopColor: palette.line },
  band: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.violet600, backgroundColor: palette.violet50, padding: 8, borderRadius: 10 },
  composerRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  input: { flex: 1, maxHeight: 120, minHeight: 40, backgroundColor: palette.sand, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, fontFamily: fonts.medium, fontSize: 14.5, color: palette.ink800 },
  send: { width: 40, height: 40, borderRadius: 20, backgroundColor: palette.rose500, alignItems: 'center', justifyContent: 'center' },
  composerMeta: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  err: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.red600 },
  scrim: { flex: 1, backgroundColor: 'rgba(27,31,50,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: palette.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 8, paddingBottom: 34 },
  sheetTitle: { fontFamily: fonts.extrabold, fontSize: 16, color: palette.ink800 },
  sheetBody: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: palette.ink600 },
  reason: { padding: 12, borderRadius: 12, borderWidth: 1, borderColor: palette.line },
  reasonOn: { borderColor: palette.rose500, backgroundColor: palette.rose100 },
  reasonText: { fontFamily: fonts.semibold, fontSize: 14, color: palette.ink800 },
});
