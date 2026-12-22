-- Patch harga: 30 Hari Rp39.000, Lifetime Rp179.000.
-- Jalankan di Supabase > SQL Editor SETELAH situs dengan harga baru tayang, supaya
-- tagihan tidak pernah lebih mahal dari harga yang tampil. Aman dijalankan berulang.
-- Isinya sama dengan create_order di schema.sql. Tagihan dan pembelian lama tidak berubah.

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

  v_id := 'SLR-' || upper(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint))
          || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
  loop
    v_code := 1 + floor(random() * 999)::integer;
    begin
      insert into public.orders (id, user_id, plan, price, unique_code, amount)
      values (v_id, v_uid, p_plan, v_price, v_code, v_price + v_code)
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
