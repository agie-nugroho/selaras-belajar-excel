-- Patch promo: 50 pembeli pertama, 30 Hari Rp24.000 dan Lifetime Rp99.000.
-- Jalankan di Supabase > SQL Editor SEBELUM situs dengan harga promo tayang, supaya
-- harga coret di situs selalu sama dengan tagihan. Aman dijalankan berulang.
-- Isinya sama dengan bagian promo dan create_order di schema.sql.
--
-- Menghentikan promo lebih awal: jalankan ulang supabase/patch-harga.sql (harga normal),
-- lalu hapus "promo" di js/config.js.
-- Cek kuota: select public.promo_left();

-- Promo 50 pembeli pertama. Kuota terpakai = tagihan promo yang sudah lunas, sedang
-- dicek admin, atau masih berjalan (60 menit). Satu promo per akun: akun yang pernah
-- membayar mendapat 0, jadi perpanjangan kembali ke harga normal.
alter table public.orders add column if not exists promo boolean not null default false;

create or replace function public.promo_left()
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is not null and exists (select 1 from public.orders where user_id = v_uid and status = 'paid') then
    return 0;
  end if;
  return greatest(0, 50 - (
    select count(*) from public.orders
     where promo
       and (status in ('paid', 'awaiting') or (status = 'pending' and created_at > now() - interval '60 minutes'))
  ))::integer;
end;
$$;

revoke all on function public.promo_left() from public;
grant execute on function public.promo_left() to anon, authenticated;

-- Membuat tagihan (atau mengembalikan tagihan terbuka yang sama).
create or replace function public.create_order(p_plan text)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_price integer;
  v_id    text;
  v_code  integer;
  v_try   integer := 0;
  v_promo boolean := false;
  o       public.orders;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;

  if p_plan = 'bulanan' then v_price := 39000;
  elsif p_plan = 'selamanya' then v_price := 179000;
  else raise exception 'unknown plan';
  end if;

  if exists (select 1 from public.profiles where id = v_uid and plan = 'selamanya') then
    raise exception 'already lifetime';
  end if;

  -- Tagihan yang tidak dibayar dalam 60 menit kedaluwarsa (kode uniknya bebas lagi).
  -- Batas ini harus sama dengan PAY_WINDOW_MS di js/account.js.
  update public.orders set status = 'expired', updated_at = now()
   where status = 'pending' and created_at < now() - interval '60 minutes';

  -- Kembalikan tagihan yang masih berjalan. Tagihan 'awaiting' (sudah klik
  -- "Saya sudah bayar") hanya ditahan 24 jam; lewat itu pengguna boleh membuat
  -- tagihan baru, sementara admin tetap bisa mengonfirmasi yang lama.
  select * into o from public.orders
   where user_id = v_uid and plan = p_plan
     and (status = 'pending' or (status = 'awaiting' and claimed_at > now() - interval '24 hours'))
   order by created_at desc limit 1;
  if found then return o; end if;

  if (select count(*) from public.orders where user_id = v_uid and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'too many orders';
  end if;

  -- Promo 50 pembeli pertama: harga harus sama dengan promo di js/config.js.
  -- Kunci supaya dua tagihan yang dibuat bersamaan tidak sama-sama mengambil kuota terakhir.
  perform pg_advisory_xact_lock(hashtext('promo'));
  if public.promo_left() > 0 then
    v_promo := true;
    v_price := case p_plan when 'bulanan' then 24000 else 99000 end;
  end if;

  v_id := 'SLR-' || upper(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint))
          || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
  loop
    v_code := 1 + floor(random() * 999)::integer;
    begin
      insert into public.orders (id, user_id, plan, price, unique_code, amount, promo)
      values (v_id, v_uid, p_plan, v_price, v_code, v_price + v_code, v_promo)
      returning * into o;
      return o;
    exception when unique_violation then
      v_try := v_try + 1;
      if v_try >= 30 then raise exception 'busy'; end if;
    end;
  end loop;
end;
$$;

revoke all on function public.create_order(text) from public, anon;
grant execute on function public.create_order(text) to authenticated;
