import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Alert, Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/fc/Button';
import { openAccountGate } from '@/lib/gate';
import { fonts, palette } from '@/theme/tokens';
import type { Author, FeedPost, GateCode, WriteResult } from '@/types/database';

import { timeAgo } from './api';

export function AuthorLine({ author, createdAt }: { author: Author | null; createdAt: string }) {
  const { t } = useTranslation();
  const ago = timeAgo(createdAt);
  const name = !author ? t('community.deletedUser') : author.anonymous ? t('community.anonymous') : author.alias ?? '—';
  const staff = author && !author.anonymous && (author.role === 'expert' || author.role === 'moderator' || author.role === 'admin');
  return (
    <View style={styles.authorRow}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{author && !author.anonymous ? (author.avatar === 'luna' ? '🌙' : author.avatar ?? '🌸') : '🌙'}</Text>
      </View>
      <Text style={styles.authorName} numberOfLines={1}>
        {name}
      </Text>
      {staff && (
        <View style={styles.staffBadge}>
          <Text style={styles.staffText}>{author.role === 'expert' ? `✓ ${author.title ?? t('community.expert')}` : t('community.moderator')}</Text>
        </View>
      )}
      <Text style={styles.time}>· {t(`community.ago.${ago.key}`, { n: ago.n })}</Text>
      {author && !author.anonymous && author.sample ? (
        // Başlangıç sohbeti: FemmeCare'in hazırladığı içerik — gerçek kullanıcı deneyimi gibi sunulmaz (küçük, şeffaf etiket).
        <View style={styles.sampleBadge} accessibilityLabel={t('community.sampleA11y')}>
          <Text style={styles.sampleText}>✨ {t('community.sample')}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** FC/Post Card */
export function PostCard({ post, groupLabel }: { post: FeedPost; groupLabel?: string }) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      style={styles.card}
      onPress={() => router.push({ pathname: '/community/post/[id]', params: { id: post.id } })}
    >
      <AuthorLine author={post.author} createdAt={post.created_at} />
      {post.status !== 'published' && (
        <Text style={styles.pending}>⏳ {t('community.inReview')}</Text>
      )}
      <Text style={styles.body} numberOfLines={6}>
        {post.body}
      </Text>
      <View style={styles.meta}>
        {groupLabel ? <Text style={styles.group}>{groupLabel}</Text> : <View />}
        <View style={styles.counts}>
          <Feather name="heart" size={13} color={post.liked ? palette.rose500 : palette.ink500} />
          <Text style={styles.count}>{post.like_count}</Text>
          <Feather name="message-circle" size={13} color={palette.ink500} />
          <Text style={styles.count}>{post.reply_count}</Text>
        </View>
      </View>
    </Pressable>
  );
}

/**
 * Yazma kapısı hatalarını kullanıcıya açıklar (CS1–CS5, CS8). true dönerse hata ele alındı.
 */
export function handleWriteError(r: Extract<WriteResult, { ok: false }> | { code: GateCode; until?: string }, t: TFunction): string | null {
  switch (r.code) {
    case 'auth':
    case 'account_required':
      openAccountGate('community');
      return null;
    case 'rules':
      router.push('/community/rules');
      return null;
    case 'verify_email':
      Alert.alert(t('community.gate.verifyTitle'), t('community.gate.verifyBody'));
      return null;
    case 'muted':
    case 'banned':
      router.push('/community/status');
      return null;
    default:
      return t(`community.gate.${r.code}`);
  }
}

/** CS7: kriz içeriği — yayınlanmaz, kullanıcı güvenlik ekranını görür. ⚕️ Metin ruh sağlığı uzmanı onaylı olmalı. */
export function SafetySheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.safety} accessibilityViewIsModal>
        <Text style={styles.safetyEmoji}>💜</Text>
        <Text style={styles.safetyTitle} accessibilityRole="header">
          {t('community.safety.title')}
        </Text>
        <Text style={styles.safetyBody}>{t('community.safety.body')}</Text>
        <Button label={t('community.safety.call')} kind="primary" onPress={() => Linking.openURL('tel:112')} />
        <Button label={t('community.safety.talk')} kind="light" onPress={() => Alert.alert(t('community.safety.talkTitle'), t('community.safety.talkBody'))} />
        <Button label={t('common.close')} kind="ghost" onPress={onClose} />
      </View>
    </Modal>
  );
}

/** C10: tıbbi acil belirti — gönderi yayınlanır ama kullanıcı yönlendirilir. ⚕️ */
export function EmergencySheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.scrim}>
        <View style={styles.sheet}>
          <Text style={styles.safetyTitle}>🚨 {t('community.emergency.title')}</Text>
          <Text style={styles.safetyBody}>{t('community.emergency.body')}</Text>
          <Button label={t('community.safety.call')} kind="primary" onPress={() => Linking.openURL('tel:112')} />
          <Button label={t('common.done')} kind="ghost" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

export const styles = StyleSheet.create({
  sampleBadge: { backgroundColor: palette.violet50, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1 },
  sampleText: { fontFamily: fonts.semibold, fontSize: 11.5, color: palette.violet600 },
  card: { backgroundColor: palette.white, borderRadius: 18, padding: 14, gap: 8 },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  avatar: { width: 26, height: 26, borderRadius: 13, backgroundColor: palette.violet50, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 14 },
  authorName: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.ink800, maxWidth: 140 },
  staffBadge: { backgroundColor: palette.violet100, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  staffText: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.violet600 },
  time: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500 },
  pending: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.violet600 },
  body: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22, color: palette.ink800 },
  meta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  group: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.ink500 },
  counts: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  count: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.ink500, marginRight: 8 },
  safety: { flex: 1, padding: 28, justifyContent: 'center', gap: 14, backgroundColor: palette.violet50 },
  safetyEmoji: { fontSize: 44, textAlign: 'center' },
  safetyTitle: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.ink800, textAlign: 'center' },
  safetyBody: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22, color: palette.ink700, textAlign: 'center' },
  scrim: { flex: 1, backgroundColor: 'rgba(27,31,50,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: palette.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, gap: 12, paddingBottom: 36 },
});
