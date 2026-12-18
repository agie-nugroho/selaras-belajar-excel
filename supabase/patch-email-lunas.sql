-- Patch 18 Des 2026: email otomatis ke pembeli saat paketnya aktif.
-- Jalankan sekali di Supabase > SQL Editor. Butuh patch-notif-order.sql
-- (pg_net + secret notif_resend_key di Vault) dan domain selaras.my.id
-- yang sudah terverifikasi di Resend.
--
-- Cara kerja: saat order berubah menjadi 'paid' (tombol Terima di #/admin
-- atau confirm_order di SQL Editor), trigger mengirim email lewat Resend ke
-- alamat akun pembeli. Trigger ditunda sampai akhir transaksi supaya masa
-- aktif yang ditulis confirm_order ke profiles sudah terbaca.
-- Balasan pembeli diarahkan ke notif_email_to (email admin) bila diisi.
-- Kalau pengiriman gagal, konfirmasi pembayaran tetap berhasil.

create or replace function public.kirim_email_paket(p_order_id text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  o        public.orders;
  v_email  text;
  v_nama   text;
  v_until  timestamptz;
  v_key    text;
  v_reply  text;
  v_paket  text;
  v_rp     text;
  v_aktif  text;
  v_bulan  text[] := array['Januari','Februari','Maret','April','Mei','Juni','Juli',
                           'Agustus','September','Oktober','November','Desember'];
  v_wib    timestamp;
  v_html   text;
  v_text   text;
  v_body   jsonb;
begin
  select * into o from public.orders where id = p_order_id;
  if not found then raise exception 'unknown order'; end if;
  if o.status <> 'paid' then return 'order belum lunas'; end if;

  select u.email, nullif(trim(p.full_name), ''), p.plan_until
    into v_email, v_nama, v_until
    from auth.users u left join public.profiles p on p.id = u.id
   where u.id = o.user_id;
  if v_email is null then return 'pembeli tanpa email'; end if;

  select max(decrypted_secret) filter (where name = 'notif_resend_key'),
         max(decrypted_secret) filter (where name = 'notif_email_to')
    into v_key, v_reply
    from vault.decrypted_secrets
   where name in ('notif_resend_key', 'notif_email_to');
  if v_key is null then return 'secret notif_resend_key belum diisi'; end if;

  v_paket := case o.plan when 'bulanan' then '30 Hari' when 'selamanya' then 'Akses Penuh' else o.plan end;
  v_rp    := 'Rp' || replace(to_char(o.amount, 'FM999,999,999'), ',', '.');
  if o.plan = 'selamanya' or v_until is null then
    v_aktif := 'tanpa batas waktu';
  else
    v_wib   := v_until at time zone 'Asia/Jakarta';
    v_aktif := 'sampai ' || extract(day from v_wib)::int || ' ' || v_bulan[extract(month from v_wib)::int]
               || ' ' || extract(year from v_wib)::int;
  end if;
  -- Nama diisi pengguna sendiri: di-escape supaya tidak bisa menyisipkan HTML.
  v_nama := coalesce(v_nama, 'teman belajar');
  v_nama := replace(replace(replace(replace(v_nama, '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;');

  v_text :=
    'Halo ' || v_nama || ',' || chr(10) || chr(10) ||
    'Pembayaran ' || v_rp || ' sudah kami terima. Paket ' || v_paket || ' kamu aktif ' || v_aktif || '.' || chr(10) ||
    'Level Menengah dan Mahir, semua latihan, dan tantangan sekarang terbuka.' || chr(10) || chr(10) ||
    'Lanjut belajar: https://selaras.my.id/#/belajar' || chr(10) || chr(10) ||
    'Nomor pesanan: ' || o.id || chr(10) ||
    'Simpan email ini sebagai bukti pembayaran. Ada pertanyaan? Balas saja email ini.' || chr(10) || chr(10) ||
    'Salam,' || chr(10) || 'Selaras';

  v_html :=
    '<div style="background:#EFECE4;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#14201A">'
    || '<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:14px;padding:28px 24px;border:1px solid #E4E0D6;box-sizing:border-box">'
    || '<p style="margin:0 0 18px;font-size:18px;font-weight:700;color:#14201A">Selaras</p>'
    || '<p style="margin:0 0 6px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#0F5A3C">Pembayaran diterima</p>'
    || '<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#14201A">Paket ' || v_paket || ' kamu sudah aktif</h1>'
    || '<p style="margin:0 0 14px;font-size:15px;line-height:1.6">Halo ' || v_nama || ',</p>'
    || '<p style="margin:0 0 14px;font-size:15px;line-height:1.6">Pembayaran <strong>' || v_rp || '</strong> sudah kami terima. '
    || 'Paket <strong>' || v_paket || '</strong> aktif <strong>' || v_aktif || '</strong>. '
    || 'Level Menengah dan Mahir, semua latihan, dan tantangan sekarang terbuka.</p>'
    || '<p style="margin:22px 0"><a href="https://selaras.my.id/#/belajar" '
    || 'style="display:inline-block;background:#0F5A3C;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:12px 22px;border-radius:10px">Lanjut belajar</a></p>'
    || '<table style="width:100%;border-collapse:collapse;font-size:14px;margin:0 0 18px">'
    || '<tr><td style="padding:6px 0;color:#5B6862">Nomor pesanan</td><td style="padding:6px 0;text-align:right;font-family:monospace;word-break:break-all">' || o.id || '</td></tr>'
    || '<tr><td style="padding:6px 0;color:#5B6862">Paket</td><td style="padding:6px 0;text-align:right">' || v_paket || '</td></tr>'
    || '<tr><td style="padding:6px 0;color:#5B6862">Dibayar</td><td style="padding:6px 0;text-align:right">' || v_rp || '</td></tr>'
    || '</table>'
    || '<p style="margin:0;font-size:13px;line-height:1.6;color:#5B6862">Simpan email ini sebagai bukti pembayaran. Ada pertanyaan? Balas saja email ini.</p>'
    || '</div></div>';

  v_body := jsonb_build_object(
    'from', 'Selaras <notif@selaras.my.id>',
    'to', jsonb_build_array(v_email),
    'subject', 'Paket ' || v_paket || ' kamu sudah aktif',
    'text', v_text,
    'html', v_html);
  if v_reply is not null then v_body := v_body || jsonb_build_object('reply_to', v_reply); end if;

  perform net.http_post(
    url     := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_key, 'Content-Type', 'application/json'),
    body    := v_body,
    timeout_milliseconds := 10000
  );
  return 'dikirim ke antrean';
end;
$$;

revoke all on function public.kirim_email_paket(text) from public, anon, authenticated;

create or replace function public.email_order_paid()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    perform public.kirim_email_paket(new.id);
  exception when others then
    -- Email tidak boleh menggagalkan konfirmasi pembayaran.
    raise warning 'email lunas % gagal: %', new.id, sqlerrm;
  end;
  return null;
end;
$$;

revoke all on function public.email_order_paid() from public, anon, authenticated;

drop trigger if exists orders_email_paid on public.orders;
create constraint trigger orders_email_paid
  after update of status on public.orders
  deferrable initially deferred
  for each row
  when (new.status = 'paid' and old.status is distinct from 'paid')
  execute function public.email_order_paid();

-- Uji coba ke pesanan lunas yang sudah ada (email terkirim ke pembelinya):
--   select public.kirim_email_paket('SLR-...');
-- Cek hasil (status_code 200 = diterima Resend):
--   select id, status_code, left(content::text, 160) from net._http_response order by id desc limit 5;
