// Push gönderici (Figma NT8 "Dağıtıcı job"): pg_cron her dakika çağırır (--no-verify-jwt).
// Zamanı gelen bildirimleri kilitleyerek alır, son kontrolleri uygular ve Expo Push API ile APNs/FCM'e iletir.
// Uç nokta idempotenttir: yalnızca kuyruktaki işleri işler, dışarıdan veri almaz.
import { createClient } from 'npm:@supabase/supabase-js@2';

type Row = { id: string; user_id: string; type: string; title: string; body: string; deeplink: string | null };
type Ticket = { status: 'ok' | 'error'; id?: string; message?: string; details?: { error?: string } };

const EXPO = 'https://exp.host/--/api/v2/push/send';
const PRIVATE = { tr: ['FemmeCare', 'Sana bir bildirim var 💜'], en: ['FemmeCare', 'You have a new notification 💜'] };
const THREAD: Record<string, string> = { expert: 'expert', community: 'community', moderation: 'community', partner: 'partner', announcement: 'news' };

Deno.serve(async () => {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  await db.rpc('push_requeue_stuck');
  const { data: rows, error } = await db.rpc('push_claim', { p_limit: 300 });
  if (error) return new Response(error.message, { status: 500 });
  const list = (rows ?? []) as Row[];
  if (!list.length) return Response.json({ processed: 0 });

  const users = [...new Set(list.map((r) => r.user_id))];
  const [{ data: profiles }, { data: tokens }] = await Promise.all([
    db.from('profiles').select('id, language, notif_enabled, notif_private, notif_muted').in('id', users),
    db.from('push_tokens').select('token, user_id').in('user_id', users),
  ]);
  const prof = new Map((profiles ?? []).map((p) => [p.id, p]));
  const toks = new Map<string, string[]>();
  for (const t of tokens ?? []) toks.set(t.user_id, [...(toks.get(t.user_id) ?? []), t.token]);

  const done = async (ids: string[], status: string, reason: string | null) => {
    if (ids.length) await db.from('notifications').update({ status, reason, sent_at: status === 'sent' ? new Date().toISOString() : null }).in('id', ids);
  };

  const messages: { nid: string; to: string; msg: Record<string, unknown> }[] = [];
  const skipped: Record<string, string[]> = {};
  for (const r of list) {
    const p = prof.get(r.user_id);
    const muted: string[] = p?.notif_muted ?? [];
    const reason = p?.notif_enabled === false ? 'disabled' : muted.includes(r.type) ? 'muted' : !toks.get(r.user_id)?.length ? 'no_token' : null;
    if (reason) {
      (skipped[reason] ??= []).push(r.id); // uygulama içi Bildirim Merkezi'nde yine görünür (NT8 kural 10)
      continue;
    }
    const lang = p?.language === 'en' ? 'en' : 'tr';
    const [title, body] = p?.notif_private ? PRIVATE[lang] : [r.title, r.body];
    for (const to of toks.get(r.user_id)!) {
      messages.push({
        nid: r.id,
        to,
        msg: { to, title, body, sound: 'default', priority: 'high', threadId: THREAD[r.type] ?? 'general', data: { deeplink: r.deeplink, nid: r.id, type: r.type } },
      });
    }
  }
  for (const [reason, ids] of Object.entries(skipped)) await done(ids, 'skipped', reason);

  const ok = new Set<string>();
  const failed = new Map<string, string>();
  const dead: string[] = [];
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' };
      const token = Deno.env.get('EXPO_ACCESS_TOKEN');
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(EXPO, { method: 'POST', headers, body: JSON.stringify(chunk.map((m) => m.msg)) });
      const json = await res.json();
      const tickets: Ticket[] = json.data ?? [];
      chunk.forEach((m, k) => {
        const tk = tickets[k];
        if (tk?.status === 'ok') ok.add(m.nid);
        else {
          if (tk?.details?.error === 'DeviceNotRegistered') dead.push(m.to);
          failed.set(m.nid, tk?.details?.error ?? tk?.message ?? `http_${res.status}`);
        }
      });
    } catch (e) {
      chunk.forEach((m) => failed.set(m.nid, String(e).slice(0, 120)));
    }
  }
  if (dead.length) await db.from('push_tokens').delete().in('token', dead);
  await done([...ok], 'sent', null);
  const fails = [...failed.entries()].filter(([id]) => !ok.has(id)); // en az bir cihaza gittiyse gönderildi say
  for (const [id, why] of fails) await done([id], 'failed', why);

  return Response.json({ processed: list.length, sent: ok.size, failed: fails.length, skipped: Object.values(skipped).flat().length });
});
