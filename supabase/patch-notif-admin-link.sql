-- Patch 22 Des 2026: notifikasi "cek pembayaran" menautkan ke dashboard admin
-- (#/admin), bukan lagi menyuruh menjalankan SQL. Butuh patch-notif-order.sql.
-- Jalankan sekali di Supabase > SQL Editor. Trigger dan secret tidak berubah.

create or replace function public.notif_order_awaiting()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_paket text := case new.plan when 'bulanan' then '30 Hari'
                                when 'selamanya' then 'Lifetime'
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
      'Cocokkan nominal di mutasi QRIS, lalu Terima atau Tolak di:' || chr(10) ||
      'https://selaras.my.id/#/admin' || chr(10) || chr(10) ||
      'Cadangan lewat SQL Editor:' || chr(10) ||
      'select public.confirm_order(''' || new.id || ''');'
    );
  exception when others then
    -- Notifikasi tidak boleh menggagalkan klaim pembeli.
    raise warning 'notif order % gagal: %', new.id, sqlerrm;
  end;
  return new;
end;
$$;

revoke all on function public.notif_order_awaiting() from public, anon, authenticated;
