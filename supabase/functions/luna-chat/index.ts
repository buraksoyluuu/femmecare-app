// Luna sohbet (Figma 16/18/22). Kota: veritabanı (luna_consume).
// Model sağlayıcısı: ANTHROPIC_API_KEY varsa Anthropic, yoksa OPENAI_API_KEY ile OpenAI.
// LUNA_PROVIDER (anthropic|openai) ve LUNA_MODEL ile değiştirilebilir. SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY Supabase tarafından sağlanır.
// ⚖️ Mesajlar yurt dışındaki model sağlayıcısına gider: KVKK açık rıza / aydınlatma metninde yer almalı.
import { createClient } from 'npm:@supabase/supabase-js@2';

import { isCrisis, isPregRedFlag, PREG_RED_NOTE, SAFETY_REPLY } from '../_shared/safety.ts';

type Provider = 'anthropic' | 'openai';
const ANTHROPIC_KEY = Deno.env.get('ANTHROPIC_API_KEY');
const OPENAI_KEY = Deno.env.get('OPENAI_API_KEY');
const PROVIDER: Provider | null =
  (Deno.env.get('LUNA_PROVIDER') as Provider | undefined) ?? (ANTHROPIC_KEY ? 'anthropic' : OPENAI_KEY ? 'openai' : null);
const DEFAULT_MODEL: Record<Provider, string> = { anthropic: 'claude-haiku-5-5', openai: 'gpt-4o-mini' };

type Msg = { role: string; content: string };

/** Sağlayıcıdan yanıt metni döner; hata olursa null. */
async function complete(system: string, messages: Msg[]): Promise<string | null> {
  if (!PROVIDER) return null;
  const model = Deno.env.get('LUNA_MODEL') ?? DEFAULT_MODEL[PROVIDER];
  if (PROVIDER === 'anthropic') {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': ANTHROPIC_KEY ?? '', 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model, max_tokens: 350, system, messages }),
    });
    if (!res.ok) { console.error('anthropic', res.status, await res.text()); return null; }
    const out = await res.json();
    return (out.content ?? []).filter((c: { type: string }) => c.type === 'text').map((c: { text: string }) => c.text).join('\n').trim();
  }
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { authorization: `Bearer ${OPENAI_KEY ?? ''}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model, max_completion_tokens: 350, messages: [{ role: 'system', content: system }, ...messages] }),
  });
  if (!res.ok) { console.error('openai', res.status, await res.text()); return null; }
  const out = await res.json();
  return (out.choices?.[0]?.message?.content ?? '').trim();
}
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const MODE_TR: Record<string, string> = {
  cycle: 'döngü takibi', ttc: 'gebe kalmaya çalışıyor', pregnancy: 'gebe', perimenopause: 'perimenopoz',
};

const DAY_MS = 86_400_000;
export function cycleContext(mode: string, lastStart: string | null, cycleLen: number | null, lmp: string | null, now = new Date()): string {
  const days = (iso: string) => Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - Date.parse(iso + 'T00:00:00Z')) / DAY_MS);
  if (mode === 'pregnancy' && lmp) {
    const d = days(lmp);
    if (d >= 0 && d < 300) return `Today the user is ${Math.floor(d / 7)} weeks ${d % 7} days pregnant.`;
    return '';
  }
  if (!lastStart) return 'No period dates logged yet.';
  const d = days(lastStart);
  if (d < 0) return '';
  if (mode === 'perimenopause') return `Last period started ${d} days ago.`;
  const len = cycleLen ?? 28;
  const cycleDay = d + 1;
  const left = len - d;
  const phase = cycleDay <= 5 ? 'menstrual' : cycleDay < len - 16 ? 'follicular' : cycleDay <= len - 12 ? 'around ovulation (estimate)' : 'luteal';
  return left >= 0
    ? `Today is cycle day ${cycleDay} (${phase} phase, estimate); next period expected in about ${left} days.`
    : `Today is cycle day ${cycleDay}; the period is ${-left} days later than the typical cycle length.`;
}

/** Önbellek sürümü: istem kuralları değişirse artırılır, eski yanıtlar kullanılmaz. */
const CACHE_VERSION = 'v2';
/** Anahtar dil + soru metni: hazır sorular moda özgü olduğundan (preg*, peri*, ttc*) mod anahtara girmez. */
async function cacheKey(locale: string, question: string) {
  const data = new TextEncoder().encode([CACHE_VERSION, locale, question.trim().toLocaleLowerCase('tr')].join('|'));
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function systemPrompt(locale: 'tr' | 'en', mode: string, extra: string) {
  const lang = locale === 'tr' ? 'Türkçe' : 'English';
  return [
    `You are Luna, the friendly companion inside FemmeCare, a cycle, pregnancy and perimenopause tracking app. Reply in ${lang}.`,
    `The user is in "${mode}" mode (${MODE_TR[mode] ?? mode}). ${extra}`,
    'Be warm, clear and SHORT: 2–4 sentences or up to 4 short bullets, at most ~70 words. Answer the actual question first, in the first sentence. Give general, evidence-based wellbeing information only.',
    'Personalize: when the user context below is relevant (cycle day, phase, days to next period, pregnancy week), refer to it naturally in one short clause, e.g. "You are on day 22, so…". Never invent data that is not given.',
    'Do not repeat the same caveat or the "not medical advice" line in every answer; the app already shows a standing disclaimer. Mention seeing a doctor only when the question or the clinical reference points below actually call for it.',
    'Never start with generic filler such as "Great question" or a restatement of the question.',
    locale === 'tr'
      ? 'Türkçe yazarken kullanıcıya "sen" diye hitap et (siz değil), sade ve doğal bir dil kullan. Tıbbi terimleri yanlış bağlamda kullanma (ör. "düşük" kelimesini yalnızca gebelik kaybı anlamında kullan). Markdown kullanma (yıldız, diyez yok); madde gerekiyorsa "• " ile kısa satırlar yaz. En fazla 6 kısa madde.'
      : 'Use a warm, informal second person.',
    'Clinical reference points (use them, do not contradict them): adult cycles are typically 21–35 days; a cycle-to-cycle difference of more than 7–9 days, cycles longer than 35 days, or no period for 90 days are reasons to see a gynecologist. Severe PMS that disrupts daily life may be PMDD and is worth discussing with a doctor. Perimenopause: if hot flashes or night sweats affect sleep or daily life, mention that effective treatments exist (hormone therapy and non-hormonal options) and should be discussed with a doctor; any bleeding after 12 months without a period, very heavy or bleeding after sex needs a doctor. Pregnancy: bleeding, fluid leakage, severe abdominal pain, severe headache or vision changes, sudden swelling, fever, or reduced baby movements mean contacting the maternity unit or 112 without waiting. Never give medication doses; refer to a doctor or pharmacist.',
    'Prefer practical, specific self-care tips (sleep, movement, salt/caffeine, symptom tracking in the app) over generic statements.',
    'Never diagnose, never prescribe medication or doses, never interpret test results as a diagnosis.',
    'When symptoms could need care (very heavy bleeding, severe pain, fever, bleeding or pain in pregnancy, reduced baby movements, fainting), tell the user to contact a doctor or emergency services (112 in Türkiye).',
    'If the user mentions self-harm or suicide, respond only with empathy and urge them to contact emergency services or a trusted person.',
    'Do not ask for or repeat personal identifiers. Do not discuss topics unrelated to health, cycle and wellbeing; gently steer back.',
  ].join('\n');
}

function jwtRole(auth: string): string | null {
  try {
    const part = auth.replace(/^Bearer\s+/i, '').split('.')[1];
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '='));
    return (JSON.parse(json) as { role?: string }).role ?? null;
  } catch {
    return null;
  }
}

type PrewarmItem = { locale: 'tr' | 'en'; mode: string; template: string; question: string };

async function prewarm(req: Request) {
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  let items: PrewarmItem[] = [];
  let withPrompts = false;
  try {
    const b = await req.json();
    items = Array.isArray(b.items) ? b.items.slice(0, 30) : [];
    withPrompts = !!b.prompts;
  } catch {
    return json(400, { code: 'body' });
  }
  if (withPrompts) {
    const { data } = await admin.from('luna_prompts').select('id, locale, text, modes').eq('active', true);
    items = (data ?? []).map((p) => ({ locale: p.locale, mode: (p.modes as string[])?.[0] ?? 'cycle', template: `srv-${p.id}`, question: p.text }));
  }
  let created = 0;
  let skipped = 0;
  const failed: string[] = [];
  for (const it of items) {
    if (!['tr', 'en'].includes(it.locale) || !it.question || it.question.length > 160) continue;
    const key = await cacheKey(it.locale, it.question);
    const { data: hit } = await admin.from('luna_answer_cache').select('cache_key').eq('cache_key', key).maybeSingle();
    if (hit) {
      skipped++;
      continue;
    }
    const raw = await complete(systemPrompt(it.locale, it.mode, ''), [{ role: 'user', content: it.question }]);
    if (!raw) {
      failed.push(it.template);
      continue;
    }
    const { error } = await admin
      .from('luna_answer_cache')
      .upsert({ cache_key: key, locale: it.locale, mode: it.mode, template: it.template, question: it.question, answer: raw }, { onConflict: 'cache_key', ignoreDuplicates: true });
    if (error) failed.push(it.template);
    else created++;
  }
  return json(200, { created, skipped, failed });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json(405, { code: 'method' });

  const auth = req.headers.get('Authorization') ?? '';
  // Toplu önbellek doldurma (yalnız service role): hazır soruların yanıtları bir kez üretilip saklanır.
  if (req.headers.get('x-luna-prewarm') === '1') {
    // İmza Supabase ağ geçidinde (verify-jwt) doğrulanır; burada yalnız rolün service_role olduğu kontrol edilir.
    if (jwtRole(auth) !== 'service_role') return json(403, { code: 'forbidden' });
    return prewarm(req);
  }
  const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: auth } },
  });
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: u } = await userClient.auth.getUser();
  if (!u.user) return json(401, { code: 'auth' });
  const uid = u.user.id;

  let body: { message?: string; locale?: string; thread_id?: string; template?: string };
  try {
    body = await req.json();
  } catch {
    return json(400, { code: 'body' });
  }
  const message = (body.message ?? '').trim();
  const locale = body.locale === 'en' ? 'en' : 'tr';
  if (!message) return json(422, { code: 'empty' });
  // L7: sohbet kimliği (istemci üretir). Geçersizse null = eski tek sohbet.
  const thread = /^[0-9a-f-]{36}$/i.test(body.thread_id ?? '') ? body.thread_id! : null;
  // Hazır öneri sorusu mu? (istemci şablon kimliği gönderir; anahtar soru metninin kendisinden türetilir)
  const template = /^[a-zA-Z0-9_:-]{2,40}$/.test(body.template ?? '') && message.length <= 160 ? body.template! : null;

  // Güvenlik yanıtı limitten bağımsızdır (PO Kararı 2).
  if (isCrisis(message)) {
    await admin.from('luna_messages').insert([
      { user_id: uid, role: 'user', content: message, safety: true, thread_id: thread },
      { user_id: uid, role: 'assistant', content: SAFETY_REPLY[locale], safety: true, thread_id: thread },
    ]);
    return json(200, { reply: SAFETY_REPLY[locale], safety: true });
  }

  // ⚖️ Luna için ayrı açık rıza yoksa sağlayıcıya hiçbir şey gönderilmez.
  const { data: consent } = await admin.from('profiles').select('luna_consent_at').eq('id', uid).maybeSingle();
  if (!consent?.luna_consent_at) return json(403, { code: 'consent' });

  // Hazır soru önbellekteyse: yapay zekâya gidilmez, kota düşülmez.
  const { data: modeRow } = await admin.from('profiles').select('mode').eq('id', uid).maybeSingle();
  const cMode = modeRow?.mode ?? 'cycle';
  const key = template ? await cacheKey(locale, message) : null;
  if (key) {
    const { data: hit } = await admin.from('luna_answer_cache').select('answer').eq('cache_key', key).eq('disabled', false).maybeSingle();
    if (hit?.answer) {
      const reply = cMode === 'pregnancy' && isPregRedFlag(message) ? `${PREG_RED_NOTE[locale]}\n\n${hit.answer}` : hit.answer;
      await admin.rpc('luna_cache_hit', { p_key: key });
      const { error: saveErr } = await admin.from('luna_messages').insert([
        { user_id: uid, role: 'user', content: message, thread_id: thread },
        { user_id: uid, role: 'assistant', content: reply, thread_id: thread },
      ]);
      return json(200, { reply, cached: true, saved: !saveErr });
    }
  }

  const { data: quota } = await userClient.rpc('luna_quota');
  const maxChars = (quota as { max_chars?: number } | null)?.max_chars ?? 300;
  if (message.length > maxChars) return json(422, { code: 'too_long', max: maxChars });

  if (!PROVIDER) return json(503, { code: 'unavailable' });

  const { data: allowed, error: qErr } = await admin.rpc('luna_consume', { p_uid: uid });
  if (qErr) return json(500, { code: 'quota_error' });
  if (!allowed) return json(402, { code: 'limit', quota });

  const [{ data: profile }, { data: history }, { data: lastCycles }] = await Promise.all([
    admin.from('profiles').select('mode, display_name, avg_cycle_length, avg_period_length, regularity, pregnancy_lmp').eq('id', uid).maybeSingle(),
    (thread
      ? admin.from('luna_messages').select('role, content').eq('user_id', uid).eq('thread_id', thread)
      : admin.from('luna_messages').select('role, content').eq('user_id', uid).is('thread_id', null)
    ).eq('safety', false).order('id', { ascending: false }).limit(10),
    admin.from('cycles').select('start_date').eq('user_id', uid).order('start_date', { ascending: false }).limit(1),
  ]);
  const mode = profile?.mode ?? 'cycle';
  const extra = [
    profile?.avg_cycle_length ? `Typical cycle ${profile.avg_cycle_length} days, period ${profile.avg_period_length ?? '?'} days.` : '',
    profile?.regularity === 'pcos' ? 'User reported PCOS.' : '',
    profile?.pregnancy_lmp ? `Last menstrual period (pregnancy dating): ${profile.pregnancy_lmp}.` : '',
    // B-36: kişisel bağlam — yalnızca Luna rızasında yazan döngü özeti (bugünkü gün/evre, gebelik haftası); belirti/not gönderilmez.
    cycleContext(mode, lastCycles?.[0]?.start_date ?? null, profile?.avg_cycle_length ?? null, profile?.pregnancy_lmp ?? null),
  ].join(' ');

  // Hazır soru: kişisel bağlam ve geçmiş OLMADAN genel yanıt üretilir ki herkes için saklanabilsin.
  const messages = key ? [{ role: 'user', content: message }] : [...(history ?? []).reverse(), { role: 'user', content: message }];
  const raw = await complete(systemPrompt(locale, mode, key ? '' : extra), messages);
  if (raw && key) {
    const { error: cErr } = await admin.from('luna_answer_cache').upsert(
      { cache_key: key, locale, mode, template: template!, question: message, answer: raw },
      { onConflict: 'cache_key', ignoreDuplicates: true },
    );
    if (cErr) console.error('luna cache save failed', cErr.message);
  }
  // Gebelikte kırmızı bayrak: modelin ne yazdığından bağımsız, sabit uyarı başa eklenir.
  const reply = raw && mode === 'pregnancy' && isPregRedFlag(message) ? `${PREG_RED_NOTE[locale]}\n\n${raw}` : raw;
  if (!reply) {
    // Hak iade edilir: model hatası kullanıcının sorusunu yemesin.
    await admin.rpc('luna_refund', { p_uid: uid });
    return json(502, { code: 'model_error' });
  }

  const { error: saveErr } = await admin.from('luna_messages').insert([
    { user_id: uid, role: 'user', content: message, thread_id: thread },
    { user_id: uid, role: 'assistant', content: reply, thread_id: thread },
  ]);
  // Kayıt hatası sessizce yutulmasın: yanıt yine döner (istemci gösterir), hata loglara düşer.
  if (saveErr) console.error('luna_messages insert failed', saveErr.message);
  return json(200, { reply, saved: !saveErr, ...(saveErr ? { save_error: saveErr.code ?? 'unknown' } : {}) });
});
