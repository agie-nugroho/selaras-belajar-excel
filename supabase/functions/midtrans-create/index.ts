// Membuat order dan transaksi Snap Midtrans untuk pengguna yang sedang masuk.
// Dipanggil dari peramban: supabase.functions.invoke('midtrans-create', { body: { plan, returnUrl } }).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { authHeader, PLANS, SERVER_KEY, SNAP_URL } from '../_shared/midtrans.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
// Contoh: https://agie-nugroho.github.io,http://localhost:5173
const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const MAX_ORDERS_PER_10_MIN = 5;

function corsHeaders(origin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : (ALLOWED_ORIGINS[0] ?? 'null'),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

/** returnUrl harus berasal dari origin yang diizinkan; selain itu pakai origin pertama. */
function finishUrl(returnUrl: unknown, orderId: string): string {
  let url: URL;
  try {
    url = new URL(String(returnUrl));
    if (!ALLOWED_ORIGINS.includes(url.origin)) throw new Error('origin');
  } catch {
    url = new URL(ALLOWED_ORIGINS[0] + '/');
  }
  url.hash = '';
  url.search = '';
  url.searchParams.set('pesanan', orderId);
  return url.toString();
}

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin') ?? '';
  const cors = corsHeaders(origin);
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  if (!ALLOWED_ORIGINS.includes(origin)) return json(403, { error: 'origin_not_allowed' });
  if (!SERVER_KEY || !SERVICE_KEY) return json(503, { error: 'payment_not_configured' });

  // Identitas diambil dari JWT pengguna, bukan dari isi permintaan.
  const userClient = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    auth: { persistSession: false },
  });
  const { data: { user }, error: userErr } = await userClient.auth.getUser();
  if (userErr || !user) return json(401, { error: 'unauthorized' });

  let body: { plan?: unknown; returnUrl?: unknown };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'bad_request' });
  }
  const planId = typeof body.plan === 'string' ? body.plan : '';
  if (!Object.hasOwn(PLANS, planId)) return json(400, { error: 'unknown_plan' });
  const plan = PLANS[planId];

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

  // Pemilik Akses Penuh tidak perlu (dan tidak boleh) membayar lagi.
  const { data: profile } = await admin.from('profiles').select('plan').eq('id', user.id).maybeSingle();
  if (profile?.plan === 'selamanya') return json(409, { error: 'already_lifetime' });

  // Batasi pembuatan order supaya endpoint tidak bisa dipakai membanjiri Midtrans.
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const { count } = await admin.from('orders').select('id', { count: 'exact', head: true })
    .eq('user_id', user.id).gte('created_at', since);
  if ((count ?? 0) >= MAX_ORDERS_PER_10_MIN) return json(429, { error: 'too_many_orders' });

  const orderId = `SLR-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const { error: insErr } = await admin.from('orders')
    .insert({ id: orderId, user_id: user.id, plan: planId, amount: plan.price });
  if (insErr) return json(500, { error: 'order_failed' });

  const name = String(user.user_metadata?.full_name ?? '').slice(0, 50);
  const snapRes = await fetch(SNAP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: authHeader() },
    body: JSON.stringify({
      transaction_details: { order_id: orderId, gross_amount: plan.price },
      item_details: [{ id: planId, price: plan.price, quantity: 1, name: plan.name }],
      customer_details: { first_name: name || undefined, email: user.email },
      callbacks: { finish: finishUrl(body.returnUrl, orderId) },
      expiry: { unit: 'hours', duration: 24 },
    }),
  }).catch(() => null);

  const snap = snapRes ? await snapRes.json().catch(() => ({})) : {};
  if (!snapRes || !snapRes.ok || typeof snap.redirect_url !== 'string') {
    await admin.from('orders').update({ status: 'failed', updated_at: new Date().toISOString() }).eq('id', orderId);
    console.error('Snap gagal', snapRes?.status, JSON.stringify(snap.error_messages ?? ''));
    return json(502, { error: 'gateway_error' });
  }

  await admin.from('orders').update({ redirect_url: snap.redirect_url }).eq('id', orderId);
  return json(200, { orderId, redirectUrl: snap.redirect_url });
});
