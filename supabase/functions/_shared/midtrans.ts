// Konfigurasi bersama Edge Function Midtrans. Semua rahasia dibaca dari
// Supabase secrets (supabase secrets set ...), tidak pernah dari kode.

export const SERVER_KEY = Deno.env.get('MIDTRANS_SERVER_KEY') ?? '';
export const IS_PRODUCTION = Deno.env.get('MIDTRANS_IS_PRODUCTION') === 'true';

export const SNAP_URL = IS_PRODUCTION
  ? 'https://app.midtrans.com/snap/v1/transactions'
  : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
export const API_BASE = IS_PRODUCTION ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com';

// Harga hanya ditentukan di sini (sama dengan js/config.js). Peramban cukup
// mengirim id paket, jadi harga tidak bisa diubah dari sisi pengguna.
export const PLANS: Record<string, { name: string; price: number }> = {
  bulanan: { name: 'Selaras Akses 30 Hari', price: 29000 },
  selamanya: { name: 'Selaras Akses Penuh (selamanya)', price: 129000 },
};

export function authHeader(): string {
  return 'Basic ' + btoa(SERVER_KEY + ':');
}

export async function sha512Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-512', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Perbandingan string dengan waktu konstan, supaya tanda tangan tidak bisa ditebak per karakter. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
