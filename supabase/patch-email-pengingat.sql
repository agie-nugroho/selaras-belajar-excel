-- Patch 22 Des 2026: email pengingat sekali kirim untuk pengguna yang sudah
-- daftar tapi belum membeli paket.
-- Jalankan sekali di Supabase > SQL Editor. Butuh patch-notif-order.sql
-- (pg_net + secret notif_resend_key di Vault) dan domain selaras.my.id
-- yang sudah terverifikasi di Resend.
--
-- Cara kerja: setiap hari pukul 11.00 WIB, pg_cron mencari akun yang
-- - emailnya sudah dikonfirmasi,
-- - mendaftar 1 sampai 3 hari lalu (akun lama tidak ikut dikirimi),
-- - masih paket gratis dan belum pernah membuat tagihan,
-- - belum pernah menerima email ini,
-- lalu mengirim satu email berisi tautan ke pelajaran contoh gratis.
-- Setiap akun hanya menerima email ini satu kali (dicatat di
-- public.email_pengingat). Maksimal 50 email per hari.

create extension if not exists pg_cron;

-- 1. Catatan siapa yang sudah dikirimi. RLS aktif tanpa policy: hanya
--    fungsi security definer di bawah yang bisa membaca/menulis.
create table if not exists public.email_pengingat (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  sent_at  timestamptz not null default now()
);
alter table public.email_pengingat enable row level security;
revoke all on public.email_pengingat from anon, authenticated;

-- 2. Pengirim. Mengembalikan jumlah email yang dimasukkan ke antrean.
create or replace function public.kirim_email_pengingat()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r       record;
  v_key   text;
  v_reply text;
  v_nama  text;
  v_text  text;
  v_html  text;
  v_body  jsonb;
  v_n     integer := 0;
  v_site  text := 'https://selaras.my.id/';
begin
  select max(decrypted_secret) filter (where name = 'notif_resend_key'),
         max(decrypted_secret) filter (where name = 'notif_email_to')
    into v_key, v_reply
    from vault.decrypted_secrets
   where name in ('notif_resend_key', 'notif_email_to');
  if v_key is null then
    raise warning 'email pengingat: secret notif_resend_key belum diisi';
    return 0;
  end if;

  for r in
    select u.id, u.email, nullif(trim(p.full_name), '') as nama
      from auth.users u
      join public.profiles p on p.id = u.id
     where u.email is not null
       and u.email_confirmed_at is not null
       and u.created_at between now() - interval '3 days' and now() - interval '1 day'
       and p.plan = 'free'
       and not exists (select 1 from public.orders o where o.user_id = u.id)
       and not exists (select 1 from public.email_pengingat e where e.user_id = u.id)
     order by u.created_at
     limit 50
  loop
    -- Catat dulu: kalau pengiriman bermasalah, akun ini tidak dikirimi ulang besok.
    insert into public.email_pengingat (user_id) values (r.id) on conflict do nothing;

    -- Nama diisi pengguna sendiri: di-escape supaya tidak bisa menyisipkan HTML.
    v_nama := coalesce(r.nama, 'teman belajar');
    v_nama := replace(replace(replace(replace(v_nama, '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;');

    v_text :=
      'Halo ' || v_nama || ',' || chr(10) || chr(10) ||
      'Terima kasih sudah daftar di Selaras. Kalau bingung mulai dari mana, coba satu pelajaran ini dulu.' || chr(10) ||
      'Isinya diambil dari materi Pro dan bisa kamu buka gratis:' || chr(10) || chr(10) ||
      '- Excel, XLOOKUP: cari data antar tabel tanpa salin-tempel' || chr(10) ||
      '  ' || v_site || '#/pelajaran/xlookup' || chr(10) ||
      '- SQL, Mengenal JOIN: gabungkan dua tabel seperti di tes analis data' || chr(10) ||
      '  ' || v_site || '#/sql/belajar/sql-join/inner-join' || chr(10) ||
      '- Supply Chain, biaya persediaan: hitung biaya simpan dan pesan' || chr(10) ||
      '  ' || v_site || '#/scm/belajar/scm-persediaan/biaya' || chr(10) || chr(10) ||
      'Langsung praktik di browser, tanpa instal apa pun.' || chr(10) || chr(10) ||
      'Email ini hanya dikirim sekali. Ada pertanyaan? Balas saja email ini.' || chr(10) || chr(10) ||
      'Salam,' || chr(10) || 'Selaras';

    v_html :=
      '<div style="background:#EFECE4;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#14201A">'
      || '<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:14px;padding:28px 24px;border:1px solid #E4E0D6;box-sizing:border-box">'
      || '<p style="margin:0 0 18px;font-size:18px;font-weight:700;color:#14201A">Selaras</p>'
      || '<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#14201A">Mulai dari satu pelajaran dulu</h1>'
      || '<p style="margin:0 0 14px;font-size:15px;line-height:1.6">Halo ' || v_nama || ',</p>'
      || '<p style="margin:0 0 18px;font-size:15px;line-height:1.6">Terima kasih sudah daftar di Selaras. Kalau bingung mulai dari mana, '
      || 'coba satu pelajaran ini dulu. Isinya diambil dari materi Pro dan bisa kamu buka gratis.</p>'
      || '<table style="width:100%;border-collapse:collapse;font-size:15px;margin:0 0 18px">'
      || '<tr><td style="padding:10px 0;border-top:1px solid #E4E0D6"><a href="' || v_site || '#/pelajaran/xlookup" style="color:#0F5A3C;font-weight:700;text-decoration:none">Excel: XLOOKUP</a>'
      || '<br><span style="font-size:14px;color:#5B6862">Cari data antar tabel tanpa salin-tempel</span></td></tr>'
      || '<tr><td style="padding:10px 0;border-top:1px solid #E4E0D6"><a href="' || v_site || '#/sql/belajar/sql-join/inner-join" style="color:#0F5A3C;font-weight:700;text-decoration:none">SQL: Mengenal JOIN</a>'
      || '<br><span style="font-size:14px;color:#5B6862">Gabungkan dua tabel seperti di tes analis data</span></td></tr>'
      || '<tr><td style="padding:10px 0;border-top:1px solid #E4E0D6;border-bottom:1px solid #E4E0D6"><a href="' || v_site || '#/scm/belajar/scm-persediaan/biaya" style="color:#0F5A3C;font-weight:700;text-decoration:none">Supply Chain: Biaya persediaan</a>'
      || '<br><span style="font-size:14px;color:#5B6862">Hitung biaya simpan dan biaya pesan</span></td></tr>'
      || '</table>'
      || '<p style="margin:0 0 14px;font-size:15px;line-height:1.6">Langsung praktik di browser, tanpa instal apa pun.</p>'
      || '<p style="margin:0;font-size:13px;line-height:1.6;color:#5B6862">Email ini hanya dikirim sekali. Ada pertanyaan? Balas saja email ini.</p>'
      || '</div></div>';

    v_body := jsonb_build_object(
      'from', 'Selaras <notif@selaras.my.id>',
      'to', jsonb_build_array(r.email),
      'subject', 'Bingung mulai dari mana? Coba satu pelajaran ini',
      'text', v_text,
      'html', v_html);
    if v_reply is not null then v_body := v_body || jsonb_build_object('reply_to', v_reply); end if;

    begin
      perform net.http_post(
        url     := 'https://api.resend.com/emails',
        headers := jsonb_build_object('Authorization', 'Bearer ' || v_key, 'Content-Type', 'application/json'),
        body    := v_body,
        timeout_milliseconds := 10000
      );
      v_n := v_n + 1;
    exception when others then
      raise warning 'email pengingat % gagal: %', r.id, sqlerrm;
    end;
  end loop;
  return v_n;
end;
$$;

revoke all on function public.kirim_email_pengingat() from public, anon, authenticated;

-- 3. Jadwal harian 11.00 WIB (04.00 UTC). Menjalankan ulang patch ini
--    memperbarui jadwal yang sama, tidak membuat jadwal ganda.
select cron.schedule('email-pengingat-harian', '0 4 * * *', 'select public.kirim_email_pengingat()');

-- Cek jadwal:
--   select jobname, schedule, active from cron.job where jobname = 'email-pengingat-harian';
-- Lihat siapa yang akan dikirimi besok tanpa mengirim apa pun:
--   select count(*) from auth.users u join public.profiles p on p.id = u.id
--    where u.email_confirmed_at is not null
--      and u.created_at between now() - interval '3 days' and now() - interval '1 day'
--      and p.plan = 'free'
--      and not exists (select 1 from public.orders o where o.user_id = u.id)
--      and not exists (select 1 from public.email_pengingat e where e.user_id = u.id);
-- Hasil kiriman terakhir (status_code 200 = diterima Resend):
--   select id, status_code, left(content::text, 160) from net._http_response order by id desc limit 5;
-- Mematikan:
--   select cron.unschedule('email-pengingat-harian');
