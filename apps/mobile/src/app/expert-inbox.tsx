import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { supabase } from '@/lib/supabase';
import { profileStyles as ps } from '@/features/profile/ui';
import { fonts, palette, radius } from '@/theme/tokens';

type Q = { id: string; topic: string; body: string; context: Record<string, unknown>; status: string; created_at: string };

/** B-24: uzman gelen kutusu — açık soruları gör, üstlen, yanıtla. Yalnızca uzman rolü (RLS + RPC kontrolü). */
export default function ExpertInbox() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [open, setOpen] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const list = useQuery({
    queryKey: ['expert-inbox'],
    queryFn: async (): Promise<Q[]> => {
      const { data, error } = await supabase
        .from('expert_questions' as never)
        .select('id, topic, body, context, status, created_at')
        .in('status', ['open', 'claimed'])
        .order('created_at', { ascending: true })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as Q[];
    },
  });
  const send = useMutation({
    mutationFn: async (v: { id: string; text: string }) => {
      await supabase.rpc('expert_claim' as never, { p_id: v.id } as never);
      const { error } = await supabase.rpc('expert_answer' as never, { p_id: v.id, p_answer: v.text } as never);
      if (error) throw error;
    },
    onSuccess: () => {
      setOpen(null);
      setAnswer('');
      qc.invalidateQueries({ queryKey: ['expert-inbox'] });
    },
  });

  return (
    <SafeAreaView style={ps.screen}>
      <ScreenHeader title={t('expertInbox.title')} />
      <ScrollView contentContainerStyle={ps.body} keyboardShouldPersistTaps="handled">
        <Text style={s.note}>⚕️ {t('expertInbox.note')}</Text>
        {list.data?.length === 0 && <Text style={s.note}>{t('expertInbox.empty')}</Text>}
        {(list.data ?? []).map((q) => (
          <View key={q.id} style={s.card}>
            <Pressable accessibilityRole="button" onPress={() => setOpen(open === q.id ? null : q.id)}>
              <Text style={s.kicker}>
                {t(`expert.topics.${q.topic}`, { defaultValue: q.topic })} · {new Date(q.created_at).toLocaleDateString()}
              </Text>
              <Text style={s.body}>{q.body}</Text>
              {Object.keys(q.context ?? {}).length > 0 && <Text style={s.ctx}>{JSON.stringify(q.context)}</Text>}
            </Pressable>
            {open === q.id && (
              <>
                <TextInput
                  value={answer}
                  onChangeText={setAnswer}
                  multiline
                  maxLength={3000}
                  placeholder={t('expertInbox.placeholder')}
                  placeholderTextColor={palette.ink500}
                  style={s.input}
                />
                <Button
                  label={t('expertInbox.send')}
                  disabled={answer.trim().length < 20}
                  loading={send.isPending}
                  onPress={() => send.mutate({ id: q.id, text: answer.trim() })}
                />
              </>
            )}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  note: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: palette.ink500 },
  card: { backgroundColor: palette.white, borderRadius: 18, padding: 14, gap: 8 },
  kicker: { fontFamily: fonts.extrabold, fontSize: 12.5, color: palette.violet600, textTransform: 'uppercase' },
  body: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21, color: palette.ink800 },
  ctx: { fontFamily: fonts.medium, fontSize: 12, color: palette.ink500 },
  input: { minHeight: 120, textAlignVertical: 'top', backgroundColor: palette.sand, borderRadius: radius.md, padding: 12, fontFamily: fonts.medium, fontSize: 15, color: palette.ink800 },
});
