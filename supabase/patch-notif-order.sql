-- Patch 12 Des 2026: pemberitahuan ke admin saat ada pembayaran yang perlu dicek.
-- Jalankan sekali di Supabase > SQL Editor.
--
-- Cara kerja: saat pembeli menekan "Saya sudah bayar" (status order jadi
-- 'awaiting'), trigger mengirim pesan lewat pg_net ke:
--   - WhatsApp kamu sendiri lewat TextMeBot ($1/bulan, demo gratis 2 hari),
--   - WhatsApp kamu sendiri lewat CallMeBot (gratis; pendaftarannya kadang ditutup),
--   - Telegram (bot sendiri, gratis), dan/atau
--   - email (Resend, gratis 3.000 email/bulan).
-- Saluran yang secret-nya belum diisi dilewati. Pengiriman berjalan di latar
-- belakang: kalau gagal, pembeli tetap bisa menyelesaikan klaimnya.
--
-- Data kontak dan API key TIDAK ditulis di file ini. Simpan di Vault
-- (bagian 2 di bawah) supaya tidak ikut ke repo.

-- 1. Ekstensi untuk HTTP dari database.
create extension if not exists pg_net with schema extensions;

-- 2. Isi secret di Vault (jalankan terpisah, ganti nilai dalam <...>).
--    Hanya isi saluran yang mau dipakai. Untuk mengganti nilai nanti:
--      select vault.update_secret(id, '<nilai baru>') from vault.secrets where name = 'notif_wa_phone';
--
--    WhatsApp (TextMeBot, textmebot.com):
--      select vault.create_secret('<62812xxxxxxx>', 'notif_tmb_phone');
--      select vault.create_secret('<apikey TextMeBot>', 'notif_tmb_apikey');
--    Telegram (bot dari @BotFather):
--      select vault.create_secret('<token bot>', 'notif_tg_token');
--      select vault.create_secret('<chat id kamu>', 'notif_tg_chat');
--    WhatsApp (CallMeBot):
--      select vault.create_secret('<62812xxxxxxx>', 'notif_wa_phone');
--      select vault.create_secret('<apikey dari CallMeBot>', 'notif_wa_apikey');
--    Email (Resend):
--      select vault.create_secret('<email kamu>', 'notif_email_to');
--      select vault.create_secret('<re_xxx API key Resend>', 'notif_resend_key');

-- 3. Fungsi pengirim. Dipakai trigger dan uji coba manual.
create or replace function public.kirim_notif_admin(p_judul text, p_isi text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_phone  text;
  v_wakey  text;
  v_to     text;
  v_rskey  text;
  v_tgtok  text;
  v_tgchat text;
  v_tmbph  text;
  v_tmbkey text;
  v_hasil  text := '';
begin
  select max(decrypted_secret) filter (where name = 'notif_wa_phone'),
         max(decrypted_secret) filter (where name = 'notif_wa_apikey'),
         max(decrypted_secret) filter (where name = 'notif_email_to'),
         max(decrypted_secret) filter (where name = 'notif_resend_key'),
         max(decrypted_secret) filter (where name = 'notif_tg_token'),
         max(decrypted_secret) filter (where name = 'notif_tg_chat'),
         max(decrypted_secret) filter (where name = 'notif_tmb_phone'),
         max(decrypted_secret) filter (where name = 'notif_tmb_apikey')
    into v_phone, v_wakey, v_to, v_rskey, v_tgtok, v_tgchat, v_tmbph, v_tmbkey
    from vault.decrypted_secrets
   where name in ('notif_wa_phone', 'notif_wa_apikey', 'notif_email_to', 'notif_resend_key',
                  'notif_tg_token', 'notif_tg_chat', 'notif_tmb_phone', 'notif_tmb_apikey');

  if v_tmbph is not null and v_tmbkey is not null then
    perform net.http_get(
      url    := 'https://api.textmebot.com/send.php',
      headers := jsonb_build_object('User-Agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
                                    'Accept', 'text/html,*/*'),
      params := jsonb_build_object('recipient', v_tmbph, 'apikey', v_tmbkey,
                                   'text', '*' || p_judul || '*' || chr(10) || p_isi),
      timeout_milliseconds := 10000
    );
    v_hasil := v_hasil || 'wa-textmebot ';
  end if;

  if v_tgtok is not null and v_tgchat is not null then
    perform net.http_post(
      url     := 'https://api.telegram.org/bot' || v_tgtok || '/sendMessage',
      headers := jsonb_build_object('Content-Type', 'application/json'),
      body    := jsonb_build_object('chat_id', v_tgchat, 'text', p_judul || chr(10) || chr(10) || p_isi),
      timeout_milliseconds := 10000
    );
    v_hasil := v_hasil || 'telegram ';
  end if;

  if v_phone is not null and v_wakey is not null then
    perform net.http_get(
      url    := 'https://api.callmebot.com/whatsapp.php',
      headers := jsonb_build_object('User-Agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
                                    'Accept', 'text/html,*/*'),
      params := jsonb_build_object('phone', v_phone, 'apikey', v_wakey,
                                   'text', '*' || p_judul || '*' || chr(10) || p_isi),
      timeout_milliseconds := 10000
    );
    v_hasil := v_hasil || 'wa ';
  end if;

  if v_to is not null and v_rskey is not null then
    perform net.http_post(
      url     := 'https://api.resend.com/emails',
      headers := jsonb_build_object('Authorization', 'Bearer ' || v_rskey,
                                    'Content-Type', 'application/json'),
      body    := jsonb_build_object('from', 'Selaras <onboarding@resend.dev>',
                                    'to', jsonb_build_array(v_to),
                                    'subject', p_judul,
                                    'text', p_isi),
      timeout_milliseconds := 10000
    );
    v_hasil := v_hasil || 'email ';
  end if;

  return coalesce(nullif(trim(v_hasil), ''), 'tidak ada saluran: isi secret di Vault dulu');
end;
$$;

revoke all on function public.kirim_notif_admin(text, text) from public, anon, authenticated;

-- 4. Trigger: kirim saat order berubah menjadi 'awaiting'.
create or replace function public.notif_order_awaiting()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_paket text := case new.plan when 'bulanan' then '30 Hari'
                                when 'selamanya' then 'Akses Penuh'
                                else new.plan end;
  v_rp    text := 'Rp' || replace(to_char(new.amount, 'FM999,999,999'), ',', '.');
  v_jam   text := to_char(coalesce(new.claimed_at, now()) at time zone 'Asia/Jakarta', 'DD-MM-YYYY HH24:MI') || ' WIB';
begin
  begin
    perform public.kirim_notif_admin(
      'Selaras: cek pembayaran ' || v_rp,
      'Ada yang menekan "Saya sudah bayar".' || chr(10) ||
      'Order  : ' || new.id || chr(10) ||
      'Paket  : ' || v_paket || chr(10) ||
      'Nominal: ' || v_rp || ' (kode unik ' || new.unique_code || ')' || chr(10) ||
      'Waktu  : ' || v_jam || chr(10) || chr(10) ||
      'Cocokkan nominal di mutasi QRIS, lalu di SQL Editor:' || chr(10) ||
      'select public.confirm_order(''' || new.id || ''');' || chr(10) ||
      'Kalau tidak masuk:' || chr(10) ||
      'select public.reject_order(''' || new.id || ''', ''nominal tidak ditemukan'');'
    );
  exception when others then
    -- Notifikasi tidak boleh menggagalkan klaim pembeli.
    raise warning 'notif order % gagal: %', new.id, sqlerrm;
  end;
  return new;
end;
$$;

revoke all on function public.notif_order_awaiting() from public, anon, authenticated;

drop trigger if exists orders_notif_awaiting on public.orders;
create trigger orders_notif_awaiting
  after update of status on public.orders
  for each row
  when (new.status = 'awaiting' and old.status is distinct from 'awaiting')
  execute function public.notif_order_awaiting();

-- 5. Uji coba (setelah secret diisi):
--      select public.kirim_notif_admin('Selaras: tes notifikasi', 'Kalau pesan ini sampai, notifikasi sudah jalan.');
--    Cek hasil pengiriman (status_code 200 = terkirim):
--      select id, status_code, left(content::text, 120) from net._http_response order by id desc limit 5;
