// Menerima notifikasi pembayaran dari Midtrans (HTTP Notification URL).
// Tidak memakai JWT Supabase (Midtrans tidak punya), jadi keasliannya
// diperiksa dua kali: tanda tangan SHA-512 dan konfirmasi status ke API Midtrans.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { API_BASE, authHeader, safeEqual, SERVER_KEY, sha512Hex } from '../_shared/midtrans.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

function mapStatus(ts: string, fraud: string | undefined): string {
  if (ts === 'settlement' || (ts === 'capture' && fraud === 'accept')) return 'paid';
  if (ts === 'deny' || ts === 'cancel' || ts === 'failure') return 'failed';
  if (ts === 'expire') return 'expired';
  if (ts === 'refund' || ts === 'partial_refund' || ts === 'chargeback' || ts === 'partial_chargeback') return 'refunded';
  return 'pending';
}

Deno.serve(async (req) => {
  const reply = (status: number, text: string) => new Response(text, { status });
  if (req.method !== 'POST') return reply(405, 'method not allowed');
  if (!SERVER_KEY || !SERVICE_KEY) return reply(503, 'not configured');

  let n: Record<string, unknown>;
  try {
    n = await req.json();
  } catch {
    return reply(400, 'bad request');
  }
  const orderId = String(n.order_id ?? '');
  const statusCode = String(n.status_code ?? '');
  const gross = String(n.gross_amount ?? '');
  const signature = String(n.signature_key ?? '');
  if (!orderId || !statusCode || !gross || !signature) return reply(400, 'bad request');

  const expected = await sha512Hex(orderId + statusCode + gross + SERVER_KEY);
  if (!safeEqual(expected, signature)) return reply(401, 'invalid signature');

  // Jangan percaya isi notifikasi saja: tanyakan status terbaru langsung ke Midtrans.
  const res = await fetch(`${API_BASE}/v2/${encodeURIComponent(orderId)}/status`, {
    headers: { Accept: 'application/json', Authorization: authHeader() },
  }).catch(() => null);
  const st = res ? await res.json().catch(() => ({})) : {};
  // Transaksi yang tidak ada di Midtrans (mis. "Test notification" di dasbor)
  // dijawab HTTP 200 dengan status_code "404" di isinya: abaikan, jangan diulang.
  if (res && res.ok && String(st.status_code ?? '') === '404') return reply(200, 'ignored');
  if (!res || !res.ok || st.order_id !== orderId) return reply(502, 'status check failed');

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
  const { error } = await admin.rpc('apply_midtrans_status', {
    p_order_id: orderId,
    p_status: mapStatus(String(st.transaction_status ?? ''), st.fraud_status),
    p_amount: Math.round(Number(st.gross_amount)),
    p_payment_type: st.payment_type ?? null,
    p_transaction_id: st.transaction_id ?? null,
  });

  if (error) {
    // Order yang tidak dikenal (mis. tombol "Test notification" di dasbor) dijawab 200
    // supaya Midtrans tidak terus mengulang.
    if (/unknown order/.test(error.message)) return reply(200, 'ignored');
    console.error('apply_midtrans_status gagal', error.message);
    return reply(500, 'error');
  }
  return reply(200, 'ok');
});
