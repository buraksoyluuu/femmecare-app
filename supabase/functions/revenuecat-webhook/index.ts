// RevenueCat webhook → entitlements. app_user_id = Supabase kullanıcı kimliği (mobilde Purchases.logIn(uid)).
// Gizli değişken: REVENUECAT_WEBHOOK_SECRET (RevenueCat panelindeki Authorization başlığı ile aynı).
// JWT doğrulaması kapalı deploy edilir (--no-verify-jwt); kimlik doğrulama paylaşılan gizli anahtarla.
import { createClient } from 'npm:@supabase/supabase-js@2';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ACTIVE = new Set(['INITIAL_PURCHASE', 'RENEWAL', 'PRODUCT_CHANGE', 'UNCANCELLATION', 'NON_RENEWING_PURCHASE', 'SUBSCRIPTION_EXTENDED', 'TEMPORARY_ENTITLEMENT_GRANT']);

Deno.serve(async (req) => {
  const secret = Deno.env.get('REVENUECAT_WEBHOOK_SECRET');
  if (!secret || req.headers.get('Authorization') !== `Bearer ${secret}`) return new Response('unauthorized', { status: 401 });
  const { event } = await req.json();
  if (!event?.type) return new Response('bad request', { status: 400 });

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const exp = event.expiration_at_ms ? new Date(event.expiration_at_ms).toISOString() : null;

  const ids: string[] = [event.app_user_id, ...(event.aliases ?? [])].filter((x: string) => UUID.test(x ?? ''));
  const uid = ids[0];

  if (event.type === 'TRANSFER') {
    for (const from of (event.transferred_from ?? []).filter((x: string) => UUID.test(x))) {
      await admin.from('entitlements').delete().eq('user_id', from).eq('source', 'revenuecat');
    }
    for (const to of (event.transferred_to ?? []).filter((x: string) => UUID.test(x))) {
      await admin.from('entitlements').upsert({ user_id: to, source: 'revenuecat', product: event.product_id ?? null, expires_at: exp, updated_at: new Date().toISOString() });
    }
    return new Response('ok');
  }
  if (!uid) return new Response('ignored (anonymous RC id)');

  if (ACTIVE.has(event.type)) {
    await admin.from('entitlements').upsert({ user_id: uid, source: 'revenuecat', product: event.product_id ?? null, expires_at: exp, updated_at: new Date().toISOString() });
  } else if (event.type === 'EXPIRATION') {
    await admin.from('entitlements').update({ expires_at: new Date(event.event_timestamp_ms ?? Date.now()).toISOString(), updated_at: new Date().toISOString() })
      .eq('user_id', uid).eq('source', 'revenuecat');
  }
  // CANCELLATION / BILLING_ISSUE: dönem sonuna kadar hak sürer (expires_at zaten dönem sonu).
  return new Response('ok');
});
