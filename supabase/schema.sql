-- Selaras: skema database Supabase
-- Jalankan sekali di Supabase Dashboard → SQL Editor → New query → Run.
-- Aman dijalankan ulang (idempotent).

-- ---------------------------------------------------------------------------
-- 1. Profil pengguna: nama dan paket
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text check (char_length(full_name) <= 80),
  plan        text not null default 'free' check (plan in ('free', 'bulanan', 'tahunan', 'selamanya')),
  plan_until  timestamptz,  -- null untuk paket selamanya
  created_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profil: baca milik sendiri" on public.profiles;
create policy "profil: baca milik sendiri" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "profil: ubah milik sendiri" on public.profiles;
create policy "profil: ubah milik sendiri" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Pengguna hanya boleh mengubah kolom nama. Kolom plan dan plan_until
-- hanya bisa diubah lewat fungsi di bawah (atau webhook pembayaran nanti).
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

-- Buat profil otomatis setiap ada pengguna baru.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 80))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Menghapus baris profil (mis. dari Table Editor) = menghapus akunnya.
-- Tanpa ini, akun login di auth.users tetap ada dan masih bisa masuk.
-- Saat akun dihapus dari Authentication → Users, profil ikut terhapus lewat
-- "on delete cascade"; fungsi ini lalu tidak menemukan apa-apa lagi untuk dihapus.
create or replace function public.handle_profile_deleted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from auth.users where id = old.id;
  return old;
end;
$$;
revoke all on function public.handle_profile_deleted() from public, anon, authenticated;

drop trigger if exists on_profile_deleted on public.profiles;
create trigger on_profile_deleted
  after delete on public.profiles
  for each row execute function public.handle_profile_deleted();

-- ---------------------------------------------------------------------------
-- 2. Progres belajar (satu baris JSON per pengguna)
-- ---------------------------------------------------------------------------
create table if not exists public.progress (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  data        jsonb not null default '{}'::jsonb check (pg_column_size(data) < 200000),
  updated_at  timestamptz not null default now()
);

alter table public.progress enable row level security;

drop policy if exists "progres: baca milik sendiri" on public.progress;
create policy "progres: baca milik sendiri" on public.progress
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "progres: tambah milik sendiri" on public.progress;
create policy "progres: tambah milik sendiri" on public.progress
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "progres: ubah milik sendiri" on public.progress;
create policy "progres: ubah milik sendiri" on public.progress
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.progress from anon;
grant select, insert, update on public.progress to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Pembayaran mode uji
-- ---------------------------------------------------------------------------
-- Saklar global. Matikan (false) saat payment gateway sungguhan sudah terpasang;
-- setelah itu paket hanya boleh diaktifkan oleh webhook pembayaran di server.
create table if not exists public.app_settings (
  key    text primary key,
  value  jsonb not null
);
alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;

insert into public.app_settings (key, value)
values ('test_payments', 'true'::jsonb)
on conflict (key) do nothing;

-- Catatan transaksi uji, berguna untuk melihat alur checkout.
create table if not exists public.payments (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  plan        text not null,
  amount      integer not null,
  status      text not null default 'test_paid',
  created_at  timestamptz not null default now()
);
alter table public.payments enable row level security;

drop policy if exists "pembayaran: baca milik sendiri" on public.payments;
create policy "pembayaran: baca milik sendiri" on public.payments
  for select to authenticated using ((select auth.uid()) = user_id);

revoke all on public.payments from anon, authenticated;
grant select on public.payments to authenticated;

create or replace function public.activate_test_plan(p_plan text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := auth.uid();
  v_enabled boolean;
  v_days    integer;
  v_amount  integer;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  select (value)::text::boolean into v_enabled from public.app_settings where key = 'test_payments';
  if coalesce(v_enabled, false) is not true then
    raise exception 'test payments are disabled';
  end if;

  if p_plan = 'bulanan' then v_days := 30;  v_amount := 39000;
  elsif p_plan = 'selamanya' then v_days := null; v_amount := 179000;
  elsif p_plan = 'free' then v_days := null; v_amount := 0;
  else raise exception 'unknown plan';
  end if;

  update public.profiles
     set plan = p_plan,
         plan_until = case when v_days is null then null else now() + make_interval(days => v_days) end
   where id = v_uid;

  if v_amount > 0 then
    insert into public.payments (user_id, plan, amount) values (v_uid, p_plan, v_amount);
  end if;
end;
$$;

revoke all on function public.activate_test_plan(text) from public, anon;
grant execute on function public.activate_test_plan(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 3b. Pembayaran QRIS statis dengan konfirmasi manual
-- ---------------------------------------------------------------------------
-- Alur:
--   1. Pengguna memilih paket → create_order() membuat tagihan. Harga ditentukan
--      di sini (bukan di peramban) dan ditambah kode unik 1–999 rupiah supaya
--      setiap tagihan terbuka punya nominal berbeda.
--   2. Pengguna scan QRIS statis, membayar TEPAT sebesar nominal itu, lalu
--      menekan "Saya sudah bayar" → claim_order() mengubah status ke 'awaiting'.
--   3. Admin mencocokkan nominal dengan mutasi QRIS, lalu di SQL Editor:
--        select * from public.admin_orders;            -- daftar tagihan
--        select public.confirm_order('SLR-...');       -- paket langsung aktif
--        select public.reject_order('SLR-...', 'alasan');
--        select public.refund_order('SLR-...');        -- setelah uang dikembalikan
--      Fungsi admin tidak bisa dipanggil dari peramban (tidak ada grant).
--   Pemberitahuan WA/email ke admin saat ada klaim: supabase/patch-notif-order.sql.

-- Mode uji dimatikan: tanpa ini pengguna yang masuk bisa memanggil
-- activate_test_plan() sendiri dan mendapat paket berbayar gratis.
update public.app_settings set value = 'false'::jsonb where key = 'test_payments';

-- Paket: 'bulanan' (akses 30 hari) dan 'selamanya' (sekali bayar, plan_until null).
-- 'tahunan' tidak dijual lagi, tetap diterima untuk akun lama yang memilikinya.
alter table public.profiles drop constraint if exists profiles_plan_check;
alter table public.profiles add constraint profiles_plan_check
  check (plan in ('free', 'bulanan', 'tahunan', 'selamanya'));

create table if not exists public.orders (
  id           text primary key check (char_length(id) between 8 and 50),
  user_id      uuid not null references auth.users (id) on delete cascade,
  plan         text not null,
  price        integer not null check (price > 0),
  unique_code  integer not null default 0 check (unique_code between 0 and 999),
  amount       integer not null check (amount > 0),  -- yang harus dibayar: price + unique_code
  status       text not null default 'pending',
  note         text check (char_length(note) <= 200),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  claimed_at   timestamptz,
  paid_at      timestamptz
);

-- Migrasi dari versi Midtrans bila tabel itu sudah pernah dibuat.
alter table public.orders add column if not exists price integer;
alter table public.orders add column if not exists unique_code integer not null default 0;
alter table public.orders add column if not exists note text;
alter table public.orders add column if not exists claimed_at timestamptz;
update public.orders set price = amount where price is null;
alter table public.orders alter column price set not null;
alter table public.orders drop column if exists redirect_url;
alter table public.orders drop column if exists payment_type;
alter table public.orders drop column if exists transaction_id;
drop function if exists public.apply_midtrans_status(text, text, integer, text, text);
update public.orders set status = 'rejected' where status = 'failed';
-- Tagihan lama tanpa kode unik tidak bisa dicocokkan dengan mutasi QRIS.
update public.orders set status = 'expired' where status = 'pending' and unique_code = 0;

alter table public.orders drop constraint if exists orders_plan_check;
alter table public.orders add constraint orders_plan_check check (plan in ('bulanan', 'selamanya'));
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending', 'awaiting', 'paid', 'rejected', 'expired', 'refunded'));

create index if not exists orders_user_created_idx on public.orders (user_id, created_at desc);
-- Dua tagihan terbuka tidak boleh punya nominal sama, supaya mutasi bisa dicocokkan.
create unique index if not exists orders_open_amount_uq on public.orders (amount)
  where status in ('pending', 'awaiting');

alter table public.orders enable row level security;

drop policy if exists "order: baca milik sendiri" on public.orders;
create policy "order: baca milik sendiri" on public.orders
  for select to authenticated using ((select auth.uid()) = user_id);

-- Peramban hanya boleh membaca; membuat dan mengubah order hanya lewat fungsi.
revoke all on public.orders from anon, authenticated;
grant select (id, plan, price, unique_code, amount, status, note, created_at, claimed_at, paid_at)
  on public.orders to authenticated;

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

-- Pengguna menandai tagihannya sudah dibayar.
create or replace function public.claim_order(p_order_id text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into o from public.orders where id = p_order_id and user_id = auth.uid() for update;
  if not found then raise exception 'unknown order'; end if;
  if o.status <> 'pending' then return o.status; end if;
  if o.created_at < now() - interval '60 minutes' then
    update public.orders set status = 'expired', updated_at = now() where id = o.id;
    return 'expired';
  end if;
  update public.orders set status = 'awaiting', claimed_at = now(), updated_at = now() where id = o.id;
  return 'awaiting';
end;
$$;

revoke all on function public.claim_order(text) from public, anon;
grant execute on function public.claim_order(text) to authenticated;

-- Pengguna membatalkan "Saya sudah bayar" yang terlanjur ditekan, supaya
-- kode QR tampil lagi. Hanya selama batas bayar 60 menit belum lewat.
create or replace function public.unclaim_order(p_order_id text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into o from public.orders where id = p_order_id and user_id = auth.uid() for update;
  if not found then raise exception 'unknown order'; end if;
  if o.status <> 'awaiting' then return o.status; end if;
  if o.created_at < now() - interval '60 minutes' then return o.status; end if;
  update public.orders set status = 'pending', claimed_at = null, updated_at = now() where id = o.id;
  return 'pending';
end;
$$;

revoke all on function public.unclaim_order(text) from public, anon;
grant execute on function public.unclaim_order(text) to authenticated;

-- ADMIN: konfirmasi pembayaran dan aktifkan paket.
create or replace function public.confirm_order(p_order_id text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  o      public.orders;
  v_prof public.profiles;
  v_base timestamptz;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'unknown order'; end if;
  if o.status = 'paid' then return 'paid'; end if;
  if o.status not in ('pending', 'awaiting', 'expired', 'rejected') then
    raise exception 'order % berstatus %, tidak bisa dikonfirmasi', o.id, o.status;
  end if;

  update public.orders set status = 'paid', paid_at = now(), updated_at = now() where id = o.id;
  select * into v_prof from public.profiles where id = o.user_id for update;

  if o.plan = 'selamanya' then
    update public.profiles set plan = 'selamanya', plan_until = null where id = o.user_id;
  elsif v_prof.plan <> 'selamanya' then
    -- 30 hari ditambahkan setelah masa aktif yang masih berjalan.
    v_base := case when v_prof.plan <> 'free' and v_prof.plan_until > now() then v_prof.plan_until else now() end;
    update public.profiles
       set plan = case when v_prof.plan = 'tahunan' and v_prof.plan_until > now() then 'tahunan' else o.plan end,
           plan_until = v_base + interval '30 days'
     where id = o.user_id;
  end if;
  insert into public.payments (user_id, plan, amount, status) values (o.user_id, o.plan, o.amount, 'paid');
  return 'paid';
end;
$$;

-- ADMIN: tolak tagihan (mis. nominal tidak masuk).
create or replace function public.reject_order(p_order_id text, p_note text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'unknown order'; end if;
  if o.status not in ('pending', 'awaiting') then
    raise exception 'order % berstatus %, tidak bisa ditolak', o.id, o.status;
  end if;
  update public.orders set status = 'rejected', note = left(p_note, 200), updated_at = now() where id = o.id;
  return 'rejected';
end;
$$;

-- ADMIN: tandai dikembalikan (setelah uang dikirim balik) dan cabut aksesnya.
create or replace function public.refund_order(p_order_id text, p_note text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'unknown order'; end if;
  if o.status <> 'paid' then raise exception 'order % belum lunas', o.id; end if;

  update public.orders set status = 'refunded', note = left(p_note, 200), updated_at = now() where id = o.id;
  if o.plan = 'selamanya' then
    update public.profiles set plan = 'free', plan_until = null where id = o.user_id and plan = 'selamanya';
  else
    update public.profiles
       set plan_until = plan_until - interval '30 days',
           plan = case when plan_until - interval '30 days' > now() then plan else 'free' end
     where id = o.user_id and plan in ('bulanan', 'tahunan');
  end if;
  insert into public.payments (user_id, plan, amount, status) values (o.user_id, o.plan, -o.amount, 'refunded');
  return 'refunded';
end;
$$;

revoke all on function public.confirm_order(text) from public, anon, authenticated;
revoke all on function public.reject_order(text, text) from public, anon, authenticated;
revoke all on function public.refund_order(text, text) from public, anon, authenticated;

-- ADMIN: daftar tagihan, yang menunggu konfirmasi paling atas.
create or replace view public.admin_orders with (security_invoker = true) as
select o.id, u.email, o.plan, o.amount, o.unique_code, o.status,
       o.created_at, o.claimed_at, o.paid_at, o.note
  from public.orders o
  join auth.users u on u.id = o.user_id
 order by (o.status = 'awaiting') desc, (o.status = 'pending') desc, o.created_at desc;
revoke all on public.admin_orders from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. XP: poin latihan, petunjuk & kunci jawaban berbayar XP, leaderboard
-- ---------------------------------------------------------------------------
-- Aturan: latihan +20, soal kuis +10 (sekali per item), bonus sambutan +30.
-- Petunjuk -5 XP, kunci jawaban -15 XP. Latihan yang diselesaikan setelah
-- membuka kunci jawabannya hanya bernilai 5 XP.
-- Catatan: jawaban diperiksa di peramban, jadi XP bisa dipalsukan sampai batas
-- total kurikulum. Daftar point_items membatasi kunci dan nilai yang sah.

create table if not exists public.point_items (
  key     text primary key,
  amount  integer not null check (amount between 0 and 100)
);
alter table public.point_items enable row level security;
revoke all on public.point_items from anon, authenticated;

create table if not exists public.xp_events (
  user_id     uuid not null references auth.users (id) on delete cascade,
  key         text not null,
  amount      integer not null,
  created_at  timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.xp_events enable row level security;
drop policy if exists "xp: baca milik sendiri" on public.xp_events;
create policy "xp: baca milik sendiri" on public.xp_events
  for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.xp_events from anon, authenticated;
grant select on public.xp_events to authenticated;

create table if not exists public.unlocks (
  user_id     uuid not null references auth.users (id) on delete cascade,
  key         text not null,
  kind        text not null check (kind in ('hint', 'solution')),
  cost        integer not null,
  created_at  timestamptz not null default now(),
  primary key (user_id, key, kind)
);
alter table public.unlocks enable row level security;
drop policy if exists "buka: baca milik sendiri" on public.unlocks;
create policy "buka: baca milik sendiri" on public.unlocks
  for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.unlocks from anon, authenticated;
grant select on public.unlocks to authenticated;

-- Ringkasan XP satu pengguna (hanya dipanggil fungsi lain).
create or replace function public.points_state(p_uid uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'balance', (select coalesce(sum(amount), 0) from public.xp_events where user_id = p_uid)
             - (select coalesce(sum(cost), 0) from public.unlocks where user_id = p_uid),
    'earned',  coalesce((select jsonb_object_agg(key, amount) from public.xp_events where user_id = p_uid), '{}'::jsonb),
    'unlocks', coalesce((select jsonb_object_agg(key || '|' || kind, cost) from public.unlocks where user_id = p_uid), '{}'::jsonb)
  );
$$;
revoke all on function public.points_state(uuid) from public, anon, authenticated;

create or replace function public.my_points()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  insert into public.xp_events (user_id, key, amount) values (v_uid, 'welcome', 30)
  on conflict (user_id, key) do nothing;
  return public.points_state(v_uid);
end;
$$;

create or replace function public.award_points(p_keys text[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  if coalesce(array_length(p_keys, 1), 0) > 300 then raise exception 'too many keys'; end if;
  insert into public.xp_events (user_id, key, amount)
  select v_uid, pi.key,
         case when exists (select 1 from public.unlocks u
                            where u.user_id = v_uid and u.key = pi.key and u.kind = 'solution')
              then least(pi.amount, 5) else pi.amount end
    from public.point_items pi
   where pi.key = any (p_keys)
  on conflict (user_id, key) do nothing;
  return public.points_state(v_uid);
end;
$$;

create or replace function public.spend_points(p_key text, p_kind text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  if p_kind not in ('hint', 'solution') then raise exception 'unknown kind'; end if;
  if p_key !~ '^ex:[a-z0-9:-]+$' then raise exception 'unknown item'; end if;
  -- Petunjuk dan kunci jawaban gratis. Kunci dicatat supaya soal itu hanya
  -- memberi XP kecil (lihat award_points) bila diselesaikan sesudahnya.
  insert into public.unlocks (user_id, key, kind, cost) values (v_uid, p_key, p_kind, 0)
  on conflict do nothing;
  return public.points_state(v_uid);
end;
$$;

-- Peringkat berdasarkan total XP yang pernah didapat (dasar level 1-100).
-- Saldo (points) tetap dikirim. Nama ditampilkan singkat: "Agie N."
-- Tipe hasil berubah dari versi lama, jadi fungsi lama dihapus dulu.
drop function if exists public.leaderboard(integer);
create or replace function public.leaderboard(p_limit integer default 20)
returns table (rank bigint, name text, earned integer, points integer, is_me boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with totals as (
    select p.id,
           coalesce(nullif(trim(p.full_name), ''), 'Pelajar') as full_name,
           (select coalesce(sum(amount), 0) from public.xp_events e where e.user_id = p.id)::integer as earned,
           (select coalesce(sum(cost), 0) from public.unlocks u where u.user_id = p.id)::integer as spent
      from public.profiles p
  ), ranked as (
    select id, full_name, earned, earned - spent as points, rank() over (order by earned desc) as rnk
      from totals
     where earned > 0
  )
  select rnk,
         split_part(full_name, ' ', 1)
           || case when split_part(full_name, ' ', 2) <> '' then ' ' || left(split_part(full_name, ' ', 2), 1) || '.' else '' end,
         earned,
         points,
         id = (select auth.uid())
    from ranked
   where rnk <= least(greatest(p_limit, 1), 50) or id = (select auth.uid())
   order by rnk, full_name;
$$;

revoke all on function public.my_points() from public, anon;
revoke all on function public.award_points(text[]) from public, anon;
revoke all on function public.spend_points(text, text) from public, anon;
revoke all on function public.leaderboard(integer) from public, anon;
grant execute on function public.my_points() to authenticated;
grant execute on function public.award_points(text[]) to authenticated;
grant execute on function public.spend_points(text, text) to authenticated;
grant execute on function public.leaderboard(integer) to authenticated;

-- Daftar item yang bernilai XP, dari js/data/lessons.js.
-- >>> point_items (dibuat otomatis oleh scripts/gen-point-items.cjs; jangan diubah manual)
-- 35 pelajaran, 91 soal latihan fungsi, 100 tantangan, 305 soal SQL/SCM, 893 item.
insert into public.point_items (key, amount) values
  ('ex:kenalan-excel:0', 20),
  ('ex:kenalan-excel:1', 20),
  ('q:kenalan-excel:0', 10),
  ('q:kenalan-excel:1', 10),
  ('q:kenalan-excel:2', 10),
  ('q:kenalan-excel:3', 10),
  ('sub:kenalan-excel:0', 5),
  ('sub:kenalan-excel:1', 5),
  ('sub:kenalan-excel:2', 5),
  ('sub:kenalan-excel:3', 5),
  ('sub:kenalan-excel:4', 5),
  ('done:kenalan-excel', 25),
  ('ex:antarmuka:0', 20),
  ('q:antarmuka:0', 10),
  ('q:antarmuka:1', 10),
  ('q:antarmuka:2', 10),
  ('sub:antarmuka:0', 5),
  ('sub:antarmuka:1', 5),
  ('sub:antarmuka:2', 5),
  ('sub:antarmuka:3', 5),
  ('sub:antarmuka:4', 5),
  ('done:antarmuka', 25),
  ('ex:input-data:0', 20),
  ('q:input-data:0', 10),
  ('q:input-data:1', 10),
  ('q:input-data:2', 10),
  ('sub:input-data:0', 5),
  ('sub:input-data:1', 5),
  ('sub:input-data:2', 5),
  ('sub:input-data:3', 5),
  ('sub:input-data:4', 5),
  ('sub:input-data:5', 5),
  ('done:input-data', 25),
  ('ex:rumus-dasar:0', 20),
  ('ex:rumus-dasar:1', 20),
  ('q:rumus-dasar:0', 10),
  ('q:rumus-dasar:1', 10),
  ('q:rumus-dasar:2', 10),
  ('sub:rumus-dasar:0', 5),
  ('sub:rumus-dasar:1', 5),
  ('sub:rumus-dasar:2', 5),
  ('sub:rumus-dasar:3', 5),
  ('done:rumus-dasar', 25),
  ('ex:referensi-sel:0', 20),
  ('ex:referensi-sel:1', 20),
  ('q:referensi-sel:0', 10),
  ('q:referensi-sel:1', 10),
  ('q:referensi-sel:2', 10),
  ('sub:referensi-sel:0', 5),
  ('sub:referensi-sel:1', 5),
  ('sub:referensi-sel:2', 5),
  ('sub:referensi-sel:3', 5),
  ('sub:referensi-sel:4', 5),
  ('done:referensi-sel', 25),
  ('ex:fungsi-dasar:0', 20),
  ('ex:fungsi-dasar:1', 20),
  ('ex:fungsi-dasar:2', 20),
  ('ex:fungsi-dasar:3', 20),
  ('q:fungsi-dasar:0', 10),
  ('q:fungsi-dasar:1', 10),
  ('q:fungsi-dasar:2', 10),
  ('sub:fungsi-dasar:0', 5),
  ('sub:fungsi-dasar:1', 5),
  ('sub:fungsi-dasar:2', 5),
  ('sub:fungsi-dasar:3', 5),
  ('sub:fungsi-dasar:4', 5),
  ('done:fungsi-dasar', 25),
  ('ex:persen-pembulatan:0', 20),
  ('ex:persen-pembulatan:1', 20),
  ('ex:persen-pembulatan:2', 20),
  ('ex:persen-pembulatan:3', 20),
  ('q:persen-pembulatan:0', 10),
  ('q:persen-pembulatan:1', 10),
  ('q:persen-pembulatan:2', 10),
  ('q:persen-pembulatan:3', 10),
  ('sub:persen-pembulatan:0', 5),
  ('sub:persen-pembulatan:1', 5),
  ('sub:persen-pembulatan:2', 5),
  ('sub:persen-pembulatan:3', 5),
  ('sub:persen-pembulatan:4', 5),
  ('sub:persen-pembulatan:5', 5),
  ('done:persen-pembulatan', 25),
  ('ex:format-sel:0', 20),
  ('q:format-sel:0', 10),
  ('q:format-sel:1', 10),
  ('q:format-sel:2', 10),
  ('sub:format-sel:0', 5),
  ('sub:format-sel:1', 5),
  ('sub:format-sel:2', 5),
  ('sub:format-sel:3', 5),
  ('done:format-sel', 25),
  ('q:urut-filter:0', 10),
  ('q:urut-filter:1', 10),
  ('q:urut-filter:2', 10),
  ('sub:urut-filter:0', 5),
  ('sub:urut-filter:1', 5),
  ('sub:urut-filter:2', 5),
  ('sub:urut-filter:3', 5),
  ('sub:urut-filter:4', 5),
  ('done:urut-filter', 25),
  ('q:data-besar:0', 10),
  ('q:data-besar:1', 10),
  ('q:data-besar:2', 10),
  ('sub:data-besar:0', 5),
  ('sub:data-besar:1', 5),
  ('sub:data-besar:2', 5),
  ('sub:data-besar:3', 5),
  ('sub:data-besar:4', 5),
  ('sub:data-besar:5', 5),
  ('done:data-besar', 25),
  ('q:excel-table:0', 10),
  ('q:excel-table:1', 10),
  ('q:excel-table:2', 10),
  ('sub:excel-table:0', 5),
  ('sub:excel-table:1', 5),
  ('sub:excel-table:2', 5),
  ('sub:excel-table:3', 5),
  ('done:excel-table', 25),
  ('ex:cek-hasil:0', 20),
  ('ex:cek-hasil:1', 20),
  ('ex:cek-hasil:2', 20),
  ('q:cek-hasil:0', 10),
  ('q:cek-hasil:1', 10),
  ('q:cek-hasil:2', 10),
  ('sub:cek-hasil:0', 5),
  ('sub:cek-hasil:1', 5),
  ('sub:cek-hasil:2', 5),
  ('sub:cek-hasil:3', 5),
  ('sub:cek-hasil:4', 5),
  ('done:cek-hasil', 25),
  ('ex:logika-if:0', 20),
  ('ex:logika-if:1', 20),
  ('ex:logika-if:2', 20),
  ('q:logika-if:0', 10),
  ('q:logika-if:1', 10),
  ('q:logika-if:2', 10),
  ('sub:logika-if:0', 5),
  ('sub:logika-if:1', 5),
  ('sub:logika-if:2', 5),
  ('sub:logika-if:3', 5),
  ('done:logika-if', 25),
  ('ex:fungsi-kondisional:0', 20),
  ('ex:fungsi-kondisional:1', 20),
  ('ex:fungsi-kondisional:2', 20),
  ('ex:fungsi-kondisional:3', 20),
  ('q:fungsi-kondisional:0', 10),
  ('q:fungsi-kondisional:1', 10),
  ('q:fungsi-kondisional:2', 10),
  ('sub:fungsi-kondisional:0', 5),
  ('sub:fungsi-kondisional:1', 5),
  ('sub:fungsi-kondisional:2', 5),
  ('sub:fungsi-kondisional:3', 5),
  ('sub:fungsi-kondisional:4', 5),
  ('done:fungsi-kondisional', 25),
  ('ex:fungsi-teks:0', 20),
  ('ex:fungsi-teks:1', 20),
  ('ex:fungsi-teks:2', 20),
  ('ex:fungsi-teks:3', 20),
  ('q:fungsi-teks:0', 10),
  ('q:fungsi-teks:1', 10),
  ('q:fungsi-teks:2', 10),
  ('sub:fungsi-teks:0', 5),
  ('sub:fungsi-teks:1', 5),
  ('sub:fungsi-teks:2', 5),
  ('sub:fungsi-teks:3', 5),
  ('done:fungsi-teks', 25),
  ('ex:membersihkan-data:0', 20),
  ('ex:membersihkan-data:1', 20),
  ('ex:membersihkan-data:2', 20),
  ('q:membersihkan-data:0', 10),
  ('q:membersihkan-data:1', 10),
  ('q:membersihkan-data:2', 10),
  ('sub:membersihkan-data:0', 5),
  ('sub:membersihkan-data:1', 5),
  ('sub:membersihkan-data:2', 5),
  ('sub:membersihkan-data:3', 5),
  ('sub:membersihkan-data:4', 5),
  ('sub:membersihkan-data:5', 5),
  ('done:membersihkan-data', 25),
  ('ex:tanggal-waktu:0', 20),
  ('ex:tanggal-waktu:1', 20),
  ('ex:tanggal-waktu:2', 20),
  ('ex:tanggal-waktu:3', 20),
  ('q:tanggal-waktu:0', 10),
  ('q:tanggal-waktu:1', 10),
  ('q:tanggal-waktu:2', 10),
  ('sub:tanggal-waktu:0', 5),
  ('sub:tanggal-waktu:1', 5),
  ('sub:tanggal-waktu:2', 5),
  ('sub:tanggal-waktu:3', 5),
  ('done:tanggal-waktu', 25),
  ('ex:jadwal-tenggat:0', 20),
  ('ex:jadwal-tenggat:1', 20),
  ('ex:jadwal-tenggat:2', 20),
  ('q:jadwal-tenggat:0', 10),
  ('q:jadwal-tenggat:1', 10),
  ('q:jadwal-tenggat:2', 10),
  ('sub:jadwal-tenggat:0', 5),
  ('sub:jadwal-tenggat:1', 5),
  ('sub:jadwal-tenggat:2', 5),
  ('sub:jadwal-tenggat:3', 5),
  ('done:jadwal-tenggat', 25),
  ('ex:vlookup:0', 20),
  ('ex:vlookup:1', 20),
  ('q:vlookup:0', 10),
  ('q:vlookup:1', 10),
  ('q:vlookup:2', 10),
  ('sub:vlookup:0', 5),
  ('sub:vlookup:1', 5),
  ('sub:vlookup:2', 5),
  ('sub:vlookup:3', 5),
  ('sub:vlookup:4', 5),
  ('done:vlookup', 25),
  ('ex:xlookup:0', 20),
  ('ex:xlookup:1', 20),
  ('ex:xlookup:2', 20),
  ('q:xlookup:0', 10),
  ('q:xlookup:1', 10),
  ('q:xlookup:2', 10),
  ('sub:xlookup:0', 5),
  ('sub:xlookup:1', 5),
  ('sub:xlookup:2', 5),
  ('sub:xlookup:3', 5),
  ('sub:xlookup:4', 5),
  ('sub:xlookup:5', 5),
  ('done:xlookup', 25),
  ('ex:error-handling:0', 20),
  ('ex:error-handling:1', 20),
  ('q:error-handling:0', 10),
  ('q:error-handling:1', 10),
  ('q:error-handling:2', 10),
  ('sub:error-handling:0', 5),
  ('sub:error-handling:1', 5),
  ('sub:error-handling:2', 5),
  ('sub:error-handling:3', 5),
  ('done:error-handling', 25),
  ('ex:cf-validasi:0', 20),
  ('q:cf-validasi:0', 10),
  ('q:cf-validasi:1', 10),
  ('q:cf-validasi:2', 10),
  ('sub:cf-validasi:0', 5),
  ('sub:cf-validasi:1', 5),
  ('sub:cf-validasi:2', 5),
  ('sub:cf-validasi:3', 5),
  ('done:cf-validasi', 25),
  ('ex:rekap-bulanan:0', 20),
  ('ex:rekap-bulanan:1', 20),
  ('ex:rekap-bulanan:2', 20),
  ('q:rekap-bulanan:0', 10),
  ('q:rekap-bulanan:1', 10),
  ('q:rekap-bulanan:2', 10),
  ('sub:rekap-bulanan:0', 5),
  ('sub:rekap-bulanan:1', 5),
  ('sub:rekap-bulanan:2', 5),
  ('sub:rekap-bulanan:3', 5),
  ('sub:rekap-bulanan:4', 5),
  ('done:rekap-bulanan', 25),
  ('q:pivottable:0', 10),
  ('q:pivottable:1', 10),
  ('q:pivottable:2', 10),
  ('sub:pivottable:0', 5),
  ('sub:pivottable:1', 5),
  ('sub:pivottable:2', 5),
  ('sub:pivottable:3', 5),
  ('sub:pivottable:4', 5),
  ('done:pivottable', 25),
  ('q:grafik:0', 10),
  ('q:grafik:1', 10),
  ('q:grafik:2', 10),
  ('sub:grafik:0', 5),
  ('sub:grafik:1', 5),
  ('sub:grafik:2', 5),
  ('sub:grafik:3', 5),
  ('sub:grafik:4', 5),
  ('done:grafik', 25),
  ('ex:index-match:0', 20),
  ('ex:index-match:1', 20),
  ('q:index-match:0', 10),
  ('q:index-match:1', 10),
  ('q:index-match:2', 10),
  ('sub:index-match:0', 5),
  ('sub:index-match:1', 5),
  ('sub:index-match:2', 5),
  ('sub:index-match:3', 5),
  ('sub:index-match:4', 5),
  ('done:index-match', 25),
  ('ex:dynamic-array:0', 20),
  ('ex:dynamic-array:1', 20),
  ('ex:dynamic-array:2', 20),
  ('ex:dynamic-array:3', 20),
  ('q:dynamic-array:0', 10),
  ('q:dynamic-array:1', 10),
  ('q:dynamic-array:2', 10),
  ('sub:dynamic-array:0', 5),
  ('sub:dynamic-array:1', 5),
  ('sub:dynamic-array:2', 5),
  ('sub:dynamic-array:3', 5),
  ('sub:dynamic-array:4', 5),
  ('sub:dynamic-array:5', 5),
  ('done:dynamic-array', 25),
  ('ex:sumproduct:0', 20),
  ('ex:sumproduct:1', 20),
  ('ex:sumproduct:2', 20),
  ('q:sumproduct:0', 10),
  ('q:sumproduct:1', 10),
  ('q:sumproduct:2', 10),
  ('sub:sumproduct:0', 5),
  ('sub:sumproduct:1', 5),
  ('sub:sumproduct:2', 5),
  ('sub:sumproduct:3', 5),
  ('sub:sumproduct:4', 5),
  ('done:sumproduct', 25),
  ('ex:ringkasan-statistik:0', 20),
  ('ex:ringkasan-statistik:1', 20),
  ('ex:ringkasan-statistik:2', 20),
  ('q:ringkasan-statistik:0', 10),
  ('q:ringkasan-statistik:1', 10),
  ('q:ringkasan-statistik:2', 10),
  ('sub:ringkasan-statistik:0', 5),
  ('sub:ringkasan-statistik:1', 5),
  ('sub:ringkasan-statistik:2', 5),
  ('sub:ringkasan-statistik:3', 5),
  ('done:ringkasan-statistik', 25),
  ('ex:peringkat-topn:0', 20),
  ('ex:peringkat-topn:1', 20),
  ('ex:peringkat-topn:2', 20),
  ('q:peringkat-topn:0', 10),
  ('q:peringkat-topn:1', 10),
  ('q:peringkat-topn:2', 10),
  ('sub:peringkat-topn:0', 5),
  ('sub:peringkat-topn:1', 5),
  ('sub:peringkat-topn:2', 5),
  ('sub:peringkat-topn:3', 5),
  ('done:peringkat-topn', 25),
  ('ex:analisis-pareto:0', 20),
  ('ex:analisis-pareto:1', 20),
  ('ex:analisis-pareto:2', 20),
  ('ex:analisis-pareto:3', 20),
  ('q:analisis-pareto:0', 10),
  ('q:analisis-pareto:1', 10),
  ('q:analisis-pareto:2', 10),
  ('sub:analisis-pareto:0', 5),
  ('sub:analisis-pareto:1', 5),
  ('sub:analisis-pareto:2', 5),
  ('sub:analisis-pareto:3', 5),
  ('sub:analisis-pareto:4', 5),
  ('done:analisis-pareto', 25),
  ('ex:analisis-tren:0', 20),
  ('ex:analisis-tren:1', 20),
  ('ex:analisis-tren:2', 20),
  ('q:analisis-tren:0', 10),
  ('q:analisis-tren:1', 10),
  ('q:analisis-tren:2', 10),
  ('sub:analisis-tren:0', 5),
  ('sub:analisis-tren:1', 5),
  ('sub:analisis-tren:2', 5),
  ('sub:analisis-tren:3', 5),
  ('sub:analisis-tren:4', 5),
  ('sub:analisis-tren:5', 5),
  ('done:analisis-tren', 25),
  ('ex:fungsi-keuangan:0', 20),
  ('ex:fungsi-keuangan:1', 20),
  ('ex:fungsi-keuangan:2', 20),
  ('ex:fungsi-keuangan:3', 20),
  ('q:fungsi-keuangan:0', 10),
  ('q:fungsi-keuangan:1', 10),
  ('q:fungsi-keuangan:2', 10),
  ('sub:fungsi-keuangan:0', 5),
  ('sub:fungsi-keuangan:1', 5),
  ('sub:fungsi-keuangan:2', 5),
  ('sub:fungsi-keuangan:3', 5),
  ('sub:fungsi-keuangan:4', 5),
  ('sub:fungsi-keuangan:5', 5),
  ('done:fungsi-keuangan', 25),
  ('q:power-query:0', 10),
  ('q:power-query:1', 10),
  ('q:power-query:2', 10),
  ('sub:power-query:0', 5),
  ('sub:power-query:1', 5),
  ('sub:power-query:2', 5),
  ('sub:power-query:3', 5),
  ('done:power-query', 25),
  ('ex:studi-kasus:0', 20),
  ('ex:studi-kasus:1', 20),
  ('ex:studi-kasus:2', 20),
  ('q:studi-kasus:0', 10),
  ('q:studi-kasus:1', 10),
  ('q:studi-kasus:2', 10),
  ('sub:studi-kasus:0', 5),
  ('sub:studi-kasus:1', 5),
  ('sub:studi-kasus:2', 5),
  ('sub:studi-kasus:3', 5),
  ('sub:studi-kasus:4', 5),
  ('sub:studi-kasus:5', 5),
  ('sub:studi-kasus:6', 5),
  ('sub:studi-kasus:7', 5),
  ('done:studi-kasus', 25),
  ('ex:fn-sum:0', 20),
  ('ex:fn-sum:1', 20),
  ('ex:fn-sum:2', 20),
  ('ex:fn-average:0', 20),
  ('ex:fn-average:1', 20),
  ('ex:fn-average:2', 20),
  ('ex:fn-count:0', 20),
  ('ex:fn-count:1', 20),
  ('ex:fn-counta:0', 20),
  ('ex:fn-counta:1', 20),
  ('ex:fn-max:0', 20),
  ('ex:fn-max:1', 20),
  ('ex:fn-min:0', 20),
  ('ex:fn-min:1', 20),
  ('ex:fn-round:0', 20),
  ('ex:fn-round:1', 20),
  ('ex:fn-round:2', 20),
  ('ex:fn-roundup:0', 20),
  ('ex:fn-roundup:1', 20),
  ('ex:fn-rounddown:0', 20),
  ('ex:fn-rounddown:1', 20),
  ('ex:fn-mod:0', 20),
  ('ex:fn-mod:1', 20),
  ('ex:fn-countif:0', 20),
  ('ex:fn-countif:1', 20),
  ('ex:fn-countif:2', 20),
  ('ex:fn-sumif:0', 20),
  ('ex:fn-sumif:1', 20),
  ('ex:fn-sumif:2', 20),
  ('ex:fn-averageif:0', 20),
  ('ex:fn-averageif:1', 20),
  ('ex:fn-countifs:0', 20),
  ('ex:fn-countifs:1', 20),
  ('ex:fn-sumifs:0', 20),
  ('ex:fn-sumifs:1', 20),
  ('ex:fn-if:0', 20),
  ('ex:fn-if:1', 20),
  ('ex:fn-if:2', 20),
  ('ex:fn-and:0', 20),
  ('ex:fn-and:1', 20),
  ('ex:fn-or:0', 20),
  ('ex:fn-or:1', 20),
  ('ex:fn-ifs:0', 20),
  ('ex:fn-ifs:1', 20),
  ('ex:fn-iferror:0', 20),
  ('ex:fn-iferror:1', 20),
  ('ex:fn-left:0', 20),
  ('ex:fn-left:1', 20),
  ('ex:fn-right:0', 20),
  ('ex:fn-right:1', 20),
  ('ex:fn-mid:0', 20),
  ('ex:fn-mid:1', 20),
  ('ex:fn-len:0', 20),
  ('ex:fn-len:1', 20),
  ('ex:fn-trim:0', 20),
  ('ex:fn-trim:1', 20),
  ('ex:fn-proper:0', 20),
  ('ex:fn-proper:1', 20),
  ('ex:fn-concat:0', 20),
  ('ex:fn-concat:1', 20),
  ('ex:fn-text:0', 20),
  ('ex:fn-text:1', 20),
  ('ex:fn-substitute:0', 20),
  ('ex:fn-substitute:1', 20),
  ('ex:fn-year:0', 20),
  ('ex:fn-year:1', 20),
  ('ex:fn-month:0', 20),
  ('ex:fn-month:1', 20),
  ('ex:fn-datedif:0', 20),
  ('ex:fn-datedif:1', 20),
  ('ex:fn-eomonth:0', 20),
  ('ex:fn-eomonth:1', 20),
  ('ex:fn-edate:0', 20),
  ('ex:fn-edate:1', 20),
  ('ex:fn-weekday:0', 20),
  ('ex:fn-weekday:1', 20),
  ('ex:fn-networkdays:0', 20),
  ('ex:fn-networkdays:1', 20),
  ('ex:fn-vlookup:0', 20),
  ('ex:fn-vlookup:1', 20),
  ('ex:fn-vlookup:2', 20),
  ('ex:fn-hlookup:0', 20),
  ('ex:fn-hlookup:1', 20),
  ('ex:fn-index:0', 20),
  ('ex:fn-index:1', 20),
  ('ex:fn-index:2', 20),
  ('ex:fn-match:0', 20),
  ('ex:fn-match:1', 20),
  ('ex:fn-xlookup:0', 20),
  ('ex:fn-xlookup:1', 20),
  ('ex:fn-xlookup:2', 20),
  ('ex:ch-status-target-sales:0', 20),
  ('ex:ch-email-karyawan:0', 20),
  ('ex:ch-sisa-anggaran:0', 20),
  ('ex:ch-stok-pesan-ulang:0', 20),
  ('ex:ch-pertumbuhan-bulanan:0', 20),
  ('ex:ch-total-penjualan-andi:0', 20),
  ('ex:ch-nama-rapi:0', 20),
  ('ex:ch-total-pengeluaran:0', 20),
  ('ex:ch-stok-per-kategori:0', 20),
  ('ex:ch-rata-rata-skor-survei:0', 20),
  ('ex:ch-harga-member:0', 20),
  ('ex:ch-rekap-kehadiran:0', 20),
  ('ex:ch-jumlah-transaksi-kota:0', 20),
  ('ex:ch-transaksi-terbesar:0', 20),
  ('ex:ch-harga-plus-ppn:0', 20),
  ('ex:ch-kategori-belanja:0', 20),
  ('ex:ch-kode-produk:0', 20),
  ('ex:ch-jumlah-karyawan-tetap:0', 20),
  ('ex:ch-tahun-masuk:0', 20),
  ('ex:ch-hasil-tes-pelamar:0', 20),
  ('ex:ch-lama-cuti:0', 20),
  ('ex:ch-selisih-anggaran:0', 20),
  ('ex:ch-persen-realisasi:0', 20),
  ('ex:ch-jumlah-faktur-belum:0', 20),
  ('ex:ch-total-piutang:0', 20),
  ('ex:ch-bunga-bulanan:0', 20),
  ('ex:ch-jumlah-barang-atk:0', 20),
  ('ex:ch-berat-tagih:0', 20),
  ('ex:ch-jumlah-kardus:0', 20),
  ('ex:ch-sisa-unit-lepas:0', 20),
  ('ex:ch-kode-lokasi:0', 20),
  ('ex:ch-median-transaksi:0', 20),
  ('ex:ch-data-kosong:0', 20),
  ('ex:ch-rentang-usia:0', 20),
  ('ex:ch-peringkat-skor:0', 20),
  ('ex:ch-rata-rata-kopi-kota:0', 30),
  ('ex:ch-hak-cuti-besar:0', 30),
  ('ex:ch-sla-tiket:0', 30),
  ('ex:ch-total-faktur-ppn:0', 30),
  ('ex:ch-cicilan-laptop:0', 30),
  ('ex:ch-subtotal-pesanan:0', 30),
  ('ex:ch-nilai-stok-gudang:0', 30),
  ('ex:ch-produk-terlaris:0', 30),
  ('ex:ch-matriks-produk-kota:0', 30),
  ('ex:ch-penjualan-periode:0', 30),
  ('ex:ch-diskon-bertingkat:0', 30),
  ('ex:ch-harga-dari-katalog:0', 30),
  ('ex:ch-kontribusi-sales:0', 30),
  ('ex:ch-masa-kerja:0', 30),
  ('ex:ch-gaji-rata-divisi:0', 30),
  ('ex:ch-inisial-nama:0', 30),
  ('ex:ch-divisi-dari-id:0', 30),
  ('ex:ch-akhir-kontrak:0', 30),
  ('ex:ch-hari-kerja-cuti:0', 30),
  ('ex:ch-jatuh-tempo-termin:0', 30),
  ('ex:ch-status-faktur:0', 30),
  ('ex:ch-piutang-per-pelanggan:0', 30),
  ('ex:ch-nilai-tabungan-rutin:0', 30),
  ('ex:ch-porsi-biaya:0', 30),
  ('ex:ch-harga-dari-kode-barang:0', 30),
  ('ex:ch-jumlah-di-bawah-minimum:0', 30),
  ('ex:ch-ongkir-zona:0', 30),
  ('ex:ch-stok-terbanyak-kategori:0', 30),
  ('ex:ch-kirim-akhir-pekan:0', 30),
  ('ex:ch-skor-di-atas-rata:0', 30),
  ('ex:ch-kuartil-atas:0', 30),
  ('ex:ch-total-tiga-teratas:0', 30),
  ('ex:ch-simpangan-baku:0', 30),
  ('ex:ch-kelompok-usia:0', 30),
  ('ex:ch-komisi-sales:0', 50),
  ('ex:ch-gaji-dan-lembur:0', 50),
  ('ex:ch-umur-piutang:0', 50),
  ('ex:ch-nomor-rak:0', 50),
  ('ex:ch-segmen-pelanggan:0', 50),
  ('ex:ch-sales-terbaik:0', 50),
  ('ex:ch-produk-per-kota:0', 50),
  ('ex:ch-bonus-capai-target:0', 50),
  ('ex:ch-penjualan-per-hari:0', 50),
  ('ex:ch-harga-psikologis:0', 50),
  ('ex:ch-nama-belakang:0', 50),
  ('ex:ch-tunjangan-masa-kerja:0', 50),
  ('ex:ch-gaji-senior-divisi:0', 50),
  ('ex:ch-jadwal-piket:0', 50),
  ('ex:ch-nomor-surat:0', 50),
  ('ex:ch-npv-proyek:0', 50),
  ('ex:ch-irr-proyek:0', 50),
  ('ex:ch-denda-keterlambatan:0', 50),
  ('ex:ch-pajak-berlapis:0', 50),
  ('ex:ch-sisa-pokok-pinjaman:0', 50),
  ('ex:ch-tagihan-per-bulan:0', 50),
  ('ex:ch-daftar-pesan-ulang:0', 50),
  ('ex:ch-nilai-stok-kritis:0', 50),
  ('ex:ch-kelas-abc:0', 50),
  ('ex:ch-perkiraan-stok-habis:0', 50),
  ('ex:ch-tarif-dua-arah:0', 50),
  ('ex:ch-korelasi-iklan:0', 50),
  ('ex:ch-prediksi-tren:0', 50),
  ('ex:ch-deteksi-pencilan:0', 50),
  ('ex:ch-pertumbuhan-tahunan:0', 50),
  ('ex:ch-median-per-kota:0', 50),
  ('ex:sql-101-select:0', 20),
  ('ex:sql-101-kolom:0', 20),
  ('ex:sql-101-hitung:0', 20),
  ('ex:sql-101-urut:0', 20),
  ('ex:sql-101-urut:1', 20),
  ('ex:sql-101-where:0', 20),
  ('ex:sql-101-where:1', 20),
  ('ex:sql-101-and-or:0', 20),
  ('ex:sql-101-and-or:1', 20),
  ('ex:sql-101-like:0', 20),
  ('ex:sql-101-unik:0', 20),
  ('ex:sql-ringkas-agregat:0', 20),
  ('ex:sql-ringkas-agregat:1', 20),
  ('ex:sql-ringkas-group-by:0', 20),
  ('ex:sql-ringkas-group-by:1', 20),
  ('ex:sql-ringkas-group-dua:0', 20),
  ('ex:sql-ringkas-having:0', 20),
  ('ex:sql-join-inner-join:0', 20),
  ('ex:sql-join-join-agregat:0', 20),
  ('ex:sql-join-omzet:0', 20),
  ('ex:sql-join-left-join:0', 20),
  ('ex:sql-join-tanpa-pasangan:0', 20),
  ('ex:sql-case-case:0', 20),
  ('ex:sql-case-case-kelompok:0', 20),
  ('ex:sql-case-case-agregat:0', 20),
  ('ex:sql-case-case-urut:0', 20),
  ('ex:sql-subquery-subquery:0', 20),
  ('ex:sql-subquery-subquery-in:0', 20),
  ('ex:sql-subquery-cte:0', 20),
  ('ex:sql-subquery-cte-bertingkat:0', 20),
  ('ex:sql-tanggal-tanggal-saring:0', 20),
  ('ex:sql-tanggal-tanggal-bulan:0', 20),
  ('ex:sql-tanggal-tanggal-selisih:0', 20),
  ('ex:sql-tanggal-tanggal-tambah:0', 20),
  ('ex:sql-teks-teks-rapi:0', 20),
  ('ex:sql-teks-teks-potong:0', 20),
  ('ex:sql-teks-null:0', 20),
  ('ex:sql-teks-coalesce:0', 20),
  ('ex:sql-window-rank:0', 20),
  ('ex:sql-window-nomor:0', 20),
  ('ex:sql-window-running-total:0', 20),
  ('ex:sql-window-lag:0', 20),
  ('ex:sql-bisnis-union:0', 20),
  ('ex:sql-bisnis-laporan-bulanan:0', 20),
  ('ex:sql-bisnis-persen:0', 20),
  ('ex:sql-bisnis-pelanggan-setia:0', 20),
  ('ex:sqlp-audit-pesanan:0', 20),
  ('ex:sqlp-audit-pesanan:1', 20),
  ('ex:sqlp-audit-pesanan:2', 20),
  ('ex:sqlp-omzet-pelanggan:0', 20),
  ('ex:sqlp-omzet-pelanggan:1', 20),
  ('ex:sqlp-omzet-pelanggan:2', 20),
  ('q:scm-dasar-apa-itu:0', 10),
  ('q:scm-dasar-apa-itu:1', 10),
  ('q:scm-dasar-hulu-hilir:0', 10),
  ('q:scm-dasar-hulu-hilir:1', 10),
  ('q:scm-dasar-lead-time:0', 10),
  ('q:scm-dasar-lead-time:1', 10),
  ('q:scm-dasar-lead-time:2', 10),
  ('q:scm-dasar-bullwhip:0', 10),
  ('q:scm-dasar-bullwhip:1', 10),
  ('q:scm-dasar-bullwhip:2', 10),
  ('q:scm-dasar-push-pull:0', 10),
  ('q:scm-dasar-push-pull:1', 10),
  ('q:scm-dasar-proses:0', 10),
  ('q:scm-dasar-proses:1', 10),
  ('q:scm-dasar-proses:2', 10),
  ('q:scm-dasar-strategi:0', 10),
  ('q:scm-dasar-strategi:1', 10),
  ('q:scm-persediaan-biaya:0', 10),
  ('q:scm-persediaan-biaya:1', 10),
  ('q:scm-persediaan-biaya:2', 10),
  ('q:scm-persediaan-eoq:0', 10),
  ('q:scm-persediaan-eoq:1', 10),
  ('q:scm-persediaan-eoq:2', 10),
  ('q:scm-persediaan-rop:0', 10),
  ('q:scm-persediaan-rop:1', 10),
  ('q:scm-persediaan-rop:2', 10),
  ('q:scm-persediaan-safety-stock:0', 10),
  ('q:scm-persediaan-safety-stock:1', 10),
  ('q:scm-persediaan-safety-stock:2', 10),
  ('q:scm-persediaan-tinjauan-berkala:0', 10),
  ('q:scm-persediaan-tinjauan-berkala:1', 10),
  ('q:scm-persediaan-tinjauan-berkala:2', 10),
  ('q:scm-persediaan-abc:0', 10),
  ('q:scm-persediaan-abc:1', 10),
  ('q:scm-persediaan-abc:2', 10),
  ('q:scm-gudang-penerimaan:0', 10),
  ('q:scm-gudang-penerimaan:1', 10),
  ('q:scm-gudang-penerimaan:2', 10),
  ('q:scm-gudang-fifo-fefo:0', 10),
  ('q:scm-gudang-fifo-fefo:1', 10),
  ('q:scm-gudang-fifo-fefo:2', 10),
  ('q:scm-gudang-slotting:0', 10),
  ('q:scm-gudang-slotting:1', 10),
  ('q:scm-gudang-slotting:2', 10),
  ('q:scm-gudang-picking:0', 10),
  ('q:scm-gudang-picking:1', 10),
  ('q:scm-gudang-picking:2', 10),
  ('q:scm-gudang-stok-opname:0', 10),
  ('q:scm-gudang-stok-opname:1', 10),
  ('q:scm-gudang-stok-opname:2', 10),
  ('q:scm-pembelian-alur-beli:0', 10),
  ('q:scm-pembelian-alur-beli:1', 10),
  ('q:scm-pembelian-alur-beli:2', 10),
  ('q:scm-pembelian-biaya-total:0', 10),
  ('q:scm-pembelian-biaya-total:1', 10),
  ('q:scm-pembelian-biaya-total:2', 10),
  ('q:scm-pembelian-diskon:0', 10),
  ('q:scm-pembelian-diskon:1', 10),
  ('q:scm-pembelian-diskon:2', 10),
  ('q:scm-pembelian-menilai:0', 10),
  ('q:scm-pembelian-menilai:1', 10),
  ('q:scm-pembelian-menilai:2', 10),
  ('q:scm-pembelian-risiko:0', 10),
  ('q:scm-pembelian-risiko:1', 10),
  ('q:scm-pembelian-risiko:2', 10),
  ('q:scm-kinerja-moving-average:0', 10),
  ('q:scm-kinerja-moving-average:1', 10),
  ('q:scm-kinerja-moving-average:2', 10),
  ('q:scm-kinerja-smoothing:0', 10),
  ('q:scm-kinerja-smoothing:1', 10),
  ('q:scm-kinerja-smoothing:2', 10),
  ('q:scm-kinerja-mad:0', 10),
  ('q:scm-kinerja-mad:1', 10),
  ('q:scm-kinerja-mad:2', 10),
  ('q:scm-kinerja-otif:0', 10),
  ('q:scm-kinerja-otif:1', 10),
  ('q:scm-kinerja-otif:2', 10),
  ('q:scm-kinerja-perputaran:0', 10),
  ('q:scm-kinerja-perputaran:1', 10),
  ('q:scm-kinerja-perputaran:2', 10),
  ('q:scm-kinerja-siklus-kas:0', 10),
  ('q:scm-kinerja-siklus-kas:1', 10),
  ('q:scm-kinerja-siklus-kas:2', 10),
  ('q:scm-perencanaan-sop:0', 10),
  ('q:scm-perencanaan-sop:1', 10),
  ('q:scm-perencanaan-sop:2', 10),
  ('q:scm-perencanaan-mrp:0', 10),
  ('q:scm-perencanaan-mrp:1', 10),
  ('q:scm-perencanaan-mrp:2', 10),
  ('q:scm-perencanaan-leher-botol:0', 10),
  ('q:scm-perencanaan-leher-botol:1', 10),
  ('q:scm-perencanaan-leher-botol:2', 10),
  ('q:scm-perencanaan-takt:0', 10),
  ('q:scm-perencanaan-takt:1', 10),
  ('q:scm-perencanaan-takt:2', 10),
  ('q:scm-distribusi-moda:0', 10),
  ('q:scm-distribusi-moda:1', 10),
  ('q:scm-distribusi-moda:2', 10),
  ('q:scm-distribusi-muatan:0', 10),
  ('q:scm-distribusi-muatan:1', 10),
  ('q:scm-distribusi-muatan:2', 10),
  ('q:scm-distribusi-transit:0', 10),
  ('q:scm-distribusi-transit:1', 10),
  ('q:scm-distribusi-transit:2', 10),
  ('q:scm-distribusi-last-mile:0', 10),
  ('q:scm-distribusi-last-mile:1', 10),
  ('q:scm-distribusi-last-mile:2', 10),
  ('q:scmp-stok-toko-bangunan:0', 10),
  ('q:scmp-stok-toko-bangunan:1', 10),
  ('q:scmp-stok-toko-bangunan:2', 10),
  ('q:scmp-stok-toko-bangunan:3', 10),
  ('q:scmp-rapor-pemasok:0', 10),
  ('q:scmp-rapor-pemasok:1', 10),
  ('q:scmp-rapor-pemasok:2', 10),
  ('q:scmp-rapor-pemasok:3', 10),
  ('q:scmp-produksi-kaus:0', 10),
  ('q:scmp-produksi-kaus:1', 10),
  ('q:scmp-produksi-kaus:2', 10),
  ('q:scmp-produksi-kaus:3', 10),
  ('q:scmp-kirim-antarkota:0', 10),
  ('q:scmp-kirim-antarkota:1', 10),
  ('q:scmp-kirim-antarkota:2', 10),
  ('q:scmp-kirim-antarkota:3', 10),
  ('ex:sqlch-kota-terbanyak:0', 20),
  ('ex:sqlch-produk-hemat:0', 20),
  ('ex:sqlch-pesanan-juni:0', 20),
  ('ex:sqlch-daftar-kontak:0', 20),
  ('ex:sqlch-produk-termahal:0', 20),
  ('ex:sqlch-jumlah-produk:0', 20),
  ('ex:sqlch-pelanggan-bandung:0', 20),
  ('ex:sqlch-produk-kopi:0', 20),
  ('ex:sqlch-harga-rata:0', 20),
  ('ex:sqlch-jumlah-selesai:0', 20),
  ('ex:sqlch-kategori-unik:0', 20),
  ('ex:sqlch-kota-unik:0', 20),
  ('ex:sqlch-produk-abjad:0', 20),
  ('ex:sqlch-pelanggan-perintis:0', 20),
  ('ex:sqlch-rentang-harga:0', 20),
  ('ex:sqlch-sedang-dikirim:0', 20),
  ('ex:sqlch-teh-dan-kopi:0', 20),
  ('ex:sqlch-harga-diskon:0', 20),
  ('ex:sqlch-nama-huruf-s:0', 20),
  ('ex:sqlch-harga-menengah:0', 20),
  ('ex:sqlch-total-barang:0', 20),
  ('ex:sqlch-riwayat-rina:0', 20),
  ('ex:sqlch-luar-jakarta:0', 20),
  ('ex:sqlch-pesanan-mei:0', 20),
  ('ex:sqlch-pelanggan-per-kota:0', 20),
  ('ex:sqlch-pesanan-per-status:0', 20),
  ('ex:sqlch-produk-per-kategori:0', 20),
  ('ex:sqlch-pesanan-terbaru:0', 20),
  ('ex:sqlch-qty-besar:0', 20),
  ('ex:sqlch-gabung-awal:0', 20),
  ('ex:sqlch-pelanggan-batal:0', 30),
  ('ex:sqlch-qty-kategori:0', 30),
  ('ex:sqlch-barang-per-pesanan:0', 30),
  ('ex:sqlch-kategori-mahal:0', 30),
  ('ex:sqlch-pesanan-bernama:0', 30),
  ('ex:sqlch-isi-pesanan:0', 30),
  ('ex:sqlch-subtotal-baris:0', 30),
  ('ex:sqlch-omzet-total:0', 30),
  ('ex:sqlch-nilai-pesanan:0', 30),
  ('ex:sqlch-frekuensi-pelanggan:0', 30),
  ('ex:sqlch-belum-pernah-pesan:0', 30),
  ('ex:sqlch-qty-terlaris:0', 30),
  ('ex:sqlch-pesanan-per-kota:0', 30),
  ('ex:sqlch-label-uang:0', 30),
  ('ex:sqlch-kelas-harga:0', 30),
  ('ex:sqlch-jumlah-per-kelas:0', 30),
  ('ex:sqlch-di-atas-rata:0', 30),
  ('ex:sqlch-berisi-v60:0', 30),
  ('ex:sqlch-pembeli-arabika:0', 30),
  ('ex:sqlch-langganan-tetap:0', 30),
  ('ex:sqlch-ragam-per-pesanan:0', 30),
  ('ex:sqlch-omzet-bulanan:0', 30),
  ('ex:sqlch-qty-kategori-selesai:0', 30),
  ('ex:sqlch-satu-jenis:0', 30),
  ('ex:sqlch-pecinta-teh:0', 30),
  ('ex:sqlch-belanja-pertama:0', 30),
  ('ex:sqlch-nilai-batal:0', 30),
  ('ex:sqlch-persen-selesai:0', 30),
  ('ex:sqlch-status-per-kota:0', 30),
  ('ex:sqlch-rentang-kategori:0', 30),
  ('ex:sqlch-baru-dan-aktif:0', 30),
  ('ex:sqlch-total-belanja:0', 30),
  ('ex:sqlch-pesanan-campur:0', 30),
  ('ex:sqlch-qty-rata-produk:0', 30),
  ('ex:sqlch-kota-belum-tuntas:0', 30),
  ('ex:sqlch-termasuk-nol:0', 30),
  ('ex:sqlch-jarak-gabung:0', 30),
  ('ex:sqlch-tiga-teratas:0', 30),
  ('ex:sqlch-akhir-pekan:0', 30),
  ('ex:sqlch-sekota-rina:0', 30),
  ('ex:sqlch-juara-kota:0', 50),
  ('ex:sqlch-jeda-belanja:0', 50),
  ('ex:sqlch-porsi-kategori:0', 50),
  ('ex:sqlch-termahal-kategori:0', 50),
  ('ex:sqlch-omzet-harian-kumulatif:0', 50),
  ('ex:sqlch-selisih-rata-kategori:0', 50),
  ('ex:sqlch-pesanan-ke-berapa:0', 50),
  ('ex:sqlch-status-terakhir:0', 50),
  ('ex:sqlch-dua-termahal:0', 50),
  ('ex:sqlch-di-atas-rata-belanja:0', 50),
  ('ex:sqlch-naik-turun-bulanan:0', 50),
  ('ex:sqlch-porsi-pelanggan:0', 50),
  ('ex:sqlch-rata-bergerak:0', 50),
  ('ex:sqlch-kategori-favorit:0', 50),
  ('ex:sqlch-kopi-dan-alat:0', 50),
  ('ex:sqlch-tiga-kelompok:0', 50),
  ('ex:sqlch-jeda-rata:0', 50),
  ('ex:sqlch-lebih-besar-dari-biasanya:0', 50),
  ('ex:sqlch-porsi-dalam-pesanan:0', 50),
  ('ex:sqlch-pesanan-kedua:0', 50),
  ('ex:sqlch-pivot-bulan:0', 50),
  ('ex:sqlch-peringkat-kota:0', 50),
  ('ex:sqlch-produk-pembuka:0', 50),
  ('ex:sqlch-kalender-rekursif:0', 50),
  ('ex:sqlch-lompatan-harga:0', 50),
  ('ex:sqlch-rekor-bulanan:0', 50),
  ('ex:sqlch-kembali-juni:0', 50),
  ('ex:sqlch-selalu-tuntas:0', 50),
  ('ex:sqlch-pertumbuhan-member:0', 50),
  ('ex:sqlch-sering-bersama:0', 50),
  ('ex:scmch-kopi-kedai:0', 20),
  ('ex:scmch-susu-fefo:0', 20),
  ('ex:scmch-rak-cocok:0', 20),
  ('ex:scmch-menginap:0', 20),
  ('ex:scmch-simpan-kipas:0', 20),
  ('ex:scmch-palet:0', 20),
  ('ex:scmch-ongkos-dus:0', 20),
  ('ex:scmch-potong-rute:0', 20),
  ('ex:scmch-ramal-empat:0', 20),
  ('ex:scmch-irama-sepatu:0', 20),
  ('ex:scmch-jarak-pesan:0', 30),
  ('ex:scmch-rop-sarung:0', 30),
  ('ex:scmch-diskon-gelas:0', 30),
  ('ex:scmch-impor-lokal:0', 30),
  ('ex:scmch-mad-roti:0', 30),
  ('ex:scmch-otif-tumpang:0', 30),
  ('ex:scmch-roda-sepeda:0', 30),
  ('ex:scmch-jalur-jahit:0', 30),
  ('ex:scmch-kas-furnitur:0', 30),
  ('ex:scmch-halus-dua:0', 30),
  ('ex:scmch-moq-mahal:0', 50),
  ('ex:scmch-harga-layanan:0', 50),
  ('ex:scmch-senin-pagi:0', 50),
  ('ex:scmch-truk-campur:0', 50),
  ('ex:scmch-ongkos-rute:0', 50),
  ('ex:scmch-dua-pemasok:0', 50),
  ('ex:scmch-skor-tipis:0', 50),
  ('ex:scmch-produksi-rata:0', 50),
  ('ex:scmch-tukar-rak:0', 50),
  ('ex:scmch-antar-ulang:0', 50)
on conflict (key) do update set amount = excluded.amount;
-- <<< point_items

-- ---------------------------------------------------------------------------
-- 5. Pengerasan: sanitasi data, ekspor data, hapus akun
-- ---------------------------------------------------------------------------

-- Nama dibersihkan di server: karakter kontrol dibuang, spasi dirapikan,
-- maksimal 80 karakter. Klien tidak bisa melewati aturan ini.
create or replace function public.sanitize_profile()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.full_name := left(trim(regexp_replace(
    regexp_replace(coalesce(new.full_name, ''), '[[:cntrl:]<>]', '', 'g'),
    '\s+', ' ', 'g')), 80);
  return new;
end;
$$;
revoke all on function public.sanitize_profile() from public, anon, authenticated;

drop trigger if exists profiles_sanitize on public.profiles;
create trigger profiles_sanitize
  before insert or update of full_name on public.profiles
  for each row execute function public.sanitize_profile();

-- Progres harus berupa objek JSON; waktu ubah selalu diisi server.
alter table public.progress drop constraint if exists progress_data_is_object;
alter table public.progress add constraint progress_data_is_object check (jsonb_typeof(data) = 'object');

create or replace function public.touch_progress()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.touch_progress() from public, anon, authenticated;

drop trigger if exists progress_touch on public.progress;
create trigger progress_touch
  before insert or update on public.progress
  for each row execute function public.touch_progress();

-- Fungsi pemicu tidak boleh dipanggil langsung lewat API.
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- Unduh semua data milik pengguna yang sedang masuk (hak akses data).
create or replace function public.export_my_data()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  return jsonb_build_object(
    'exported_at', now(),
    'profile',  (select to_jsonb(p) - 'id' from public.profiles p where p.id = v_uid),
    'progress', (select jsonb_build_object('data', g.data, 'updated_at', g.updated_at) from public.progress g where g.user_id = v_uid),
    'xp',       coalesce((select jsonb_agg(jsonb_build_object('key', key, 'amount', amount, 'at', created_at) order by created_at) from public.xp_events where user_id = v_uid), '[]'::jsonb),
    'unlocks',  coalesce((select jsonb_agg(jsonb_build_object('key', key, 'kind', kind, 'cost', cost, 'at', created_at) order by created_at) from public.unlocks where user_id = v_uid), '[]'::jsonb),
    'payments', coalesce((select jsonb_agg(jsonb_build_object('plan', plan, 'amount', amount, 'status', status, 'at', created_at) order by created_at) from public.payments where user_id = v_uid), '[]'::jsonb),
    'orders',   coalesce((select jsonb_agg(jsonb_build_object('id', id, 'plan', plan, 'amount', amount, 'status', status, 'at', created_at, 'claimed_at', claimed_at, 'paid_at', paid_at) order by created_at) from public.orders where user_id = v_uid), '[]'::jsonb),
    'certificates', coalesce((select jsonb_agg(to_jsonb(c) - 'user_id' order by issued_at) from public.certificates c where c.user_id = v_uid), '[]'::jsonb),
    'feedback', coalesce((select jsonb_agg(jsonb_build_object('topic', topic, 'message', message, 'at', created_at) order by created_at) from public.feedback where user_id = v_uid), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;

-- Hapus akun sendiri. Semua tabel di atas memakai "on delete cascade",
-- jadi profil, progres, XP, dan riwayat pembayaran uji ikut terhapus.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  delete from auth.users where id = v_uid;
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Akun "yatim": baris auth.users masih ada, tapi profilnya sudah dihapus
-- (mis. dihapus lewat Table Editor sebelum trigger on_profile_deleted dipasang).
-- Akun seperti ini tidak bisa masuk (dianggap sudah dihapus) dan emailnya juga
-- tidak bisa dipakai daftar lagi. Saat pemiliknya mencoba masuk, aplikasi
-- memanggil fungsi ini untuk membersihkan sisa akunnya.
-- Aman: hanya menghapus akun si pemanggil, dan HANYA bila profilnya memang
-- tidak ada di server (bukan sekadar gagal terbaca di peramban).
create or replace function public.delete_orphan_self()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  if exists (select 1 from public.profiles where id = v_uid) then return false; end if;
  delete from auth.users where id = v_uid;
  return true;
end;
$$;
revoke all on function public.delete_orphan_self() from public, anon;
grant execute on function public.delete_orphan_self() to authenticated;

-- Bersihkan akun yatim yang sudah ada (sekali jalan, aman diulang).
-- Untuk melihat dulu siapa saja yang terhapus:
--   select u.id, u.email, u.created_at from auth.users u
--   where not exists (select 1 from public.profiles p where p.id = u.id);
delete from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- ===========================================================================
-- Patch Sertifikat: satu sertifikat per level Excel, satu per materi SQL dan
-- Supply Chain, ditambah "Tamat Excel", "Tamat SQL", dan "Tamat Supply Chain".
-- --
-- Aturan terbit (diperiksa di server):
--   * pemula / menengah / mahir: semua pelajaran level itu tercatat selesai di
--     tabel progress, nilai ujian akhir minimal 80%, dan untuk menengah/mahir
--     paket Pro masih aktif saat ujian.
--   * materi SQL / Supply Chain (mis. sql-join, scm-gudang): XP semua pelajaran
--     materi itu tercatat di xp_events, nilai ujian akhir minimal 80%, dan paket Pro
--     masih aktif (kecuali materi gratis: sql-101 dan scm-dasar). Daftar pelajarannya
--     diambil dari point_items, jadi jalankan patch-xp.sql lebih dulu.
--   * selaras / sql / scm (Tamat): semua sertifikat level atau materi produk itu
--     sudah dimiliki. Tanpa ujian lagi. Sertifikat lama tetap berlaku.
--   * Nama di sertifikat diambil dari profiles.full_name saat terbit.
-- Satu pengguna hanya punya satu sertifikat per jenis.
-- ===========================================================================

create table if not exists public.certificates (
  code       text primary key check (code ~ '^SLR-[0-9A-F]{5}-[0-9A-F]{5}$'),
  user_id    uuid not null references auth.users (id) on delete cascade,
  kind       text not null,
  full_name  text not null check (char_length(full_name) between 1 and 80),
  score      smallint,
  total      smallint,
  issued_at  timestamptz not null default now(),
  unique (user_id, kind)
);

-- Jenis yang boleh terbit diperiksa lagi di issue_certificate.
alter table public.certificates drop constraint if exists certificates_kind_check;
alter table public.certificates add constraint certificates_kind_check
  check (kind ~ '^(pemula|menengah|mahir|selaras|(sql|scm)(-[a-z0-9]+)?)$');

alter table public.certificates enable row level security;

drop policy if exists "sertifikat: baca milik sendiri" on public.certificates;
create policy "sertifikat: baca milik sendiri" on public.certificates
  for select to authenticated using ((select auth.uid()) = user_id);

-- Hanya fungsi di bawah yang boleh menulis.
revoke all on public.certificates from anon, authenticated;
grant select on public.certificates to authenticated;

-- Daftar pelajaran per level. Harus sama dengan js/data/lessons.js
-- (dicek oleh tests/cert.test.js).
create or replace function public.cert_lessons(p_kind text)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select case p_kind
    when 'pemula' then array['antarmuka', 'input-data', 'rumus-dasar', 'referensi-sel', 'fungsi-dasar', 'persen-pembulatan', 'format-sel', 'urut-filter', 'data-besar', 'excel-table', 'cek-hasil']
    when 'menengah' then array['logika-if', 'fungsi-kondisional', 'fungsi-teks', 'membersihkan-data', 'tanggal-waktu', 'jadwal-tenggat', 'vlookup', 'xlookup', 'error-handling', 'cf-validasi', 'rekap-bulanan', 'pivottable', 'grafik']
    when 'mahir' then array['index-match', 'dynamic-array', 'sumproduct', 'ringkasan-statistik', 'peringkat-topn', 'analisis-pareto', 'analisis-tren', 'fungsi-keuangan', 'power-query', 'studi-kasus']
  end;
$$;

-- Sertifikat yang harus terkumpul untuk "Tamat" tiap produk. Daftar materi SQL dan
-- Supply Chain harus sama dengan js/data/track-*.js (dicek oleh tests/cert.test.js).
create or replace function public.cert_parts(p_kind text)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select case p_kind
    when 'selaras' then array['pemula', 'menengah', 'mahir']
    when 'sql' then array['sql-101', 'sql-ringkas', 'sql-join', 'sql-case', 'sql-subquery', 'sql-tanggal', 'sql-teks', 'sql-window', 'sql-bisnis']
    when 'scm' then array['scm-dasar', 'scm-persediaan', 'scm-gudang', 'scm-pembelian', 'scm-kinerja', 'scm-perencanaan', 'scm-distribusi']
  end;
$$;

create or replace function public.issue_certificate(p_kind text, p_score integer default null, p_total integer default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_name  text;
  v_plan  text;
  v_until timestamptz;
  v_done  jsonb;
  v_like  text;
  v_code  text;
  v_row   public.certificates;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  if p_kind is null or not (p_kind in ('selaras', 'sql', 'scm')
     or p_kind = any (public.cert_parts('selaras') || public.cert_parts('sql') || public.cert_parts('scm'))) then
    raise exception 'certificate kind';
  end if;

  -- Sudah punya: kembalikan yang lama, jangan terbitkan ulang.
  select * into v_row from public.certificates where user_id = v_uid and kind = p_kind;
  if found then return to_jsonb(v_row) - 'user_id'; end if;

  select full_name, plan, plan_until into v_name, v_plan, v_until from public.profiles where id = v_uid;
  v_name := btrim(coalesce(v_name, ''));
  if v_name = '' then raise exception 'certificate name required'; end if;

  if p_kind in ('selaras', 'sql', 'scm') then
    if (select count(*) from public.certificates
        where user_id = v_uid and kind = any (public.cert_parts(p_kind))) < cardinality(public.cert_parts(p_kind)) then
      raise exception 'certificate requirements';
    end if;
    p_score := null;
    p_total := null;
  else
    if p_kind not in ('pemula', 'sql-101', 'scm-dasar')
       and not (coalesce(v_plan, 'free') <> 'free' and (v_until is null or v_until > now())) then
      raise exception 'certificate plan';
    end if;
    if p_kind like 'sql-%' or p_kind like 'scm-%' then
      -- Kunci pelajaran: ex:sql-<materi>-<pelajaran>:<n> dan q:scm-<materi>-<pelajaran>:<n>.
      v_like := case when p_kind like 'sql-%' then 'ex:' else 'q:' end || p_kind || '-%';
      if not exists (select 1 from public.point_items i where i.key like v_like) then
        raise exception 'certificate kind';
      end if;
      if exists (
        select 1 from public.point_items i
        where i.key like v_like
          and not exists (select 1 from public.xp_events e where e.user_id = v_uid and e.key = i.key)
      ) then
        raise exception 'certificate requirements';
      end if;
    else
      select data -> 'done' into v_done from public.progress where user_id = v_uid;
      if v_done is null or jsonb_typeof(v_done) <> 'object'
         or not (v_done ?& public.cert_lessons(p_kind)) then
        raise exception 'certificate requirements';
      end if;
    end if;
    if p_total is null or p_total < 10 or p_total > 30
       or p_score is null or p_score < 0 or p_score > p_total
       or p_score * 100 < p_total * 80 then
      raise exception 'certificate score';
    end if;
  end if;

  loop
    v_code := 'SLR-' || upper(substr(md5(gen_random_uuid()::text), 1, 5))
           || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 5));
    begin
      insert into public.certificates (code, user_id, kind, full_name, score, total)
      values (v_code, v_uid, p_kind, left(v_name, 80), p_score, p_total)
      returning * into v_row;
      exit;
    exception when unique_violation then
      -- Kode bentrok, atau sertifikat yang sama baru saja terbit dari tab lain.
      select * into v_row from public.certificates where user_id = v_uid and kind = p_kind;
      if found then exit; end if;
    end;
  end loop;

  return to_jsonb(v_row) - 'user_id';
end;
$$;
revoke all on function public.issue_certificate(text, integer, integer) from public, anon;
grant execute on function public.issue_certificate(text, integer, integer) to authenticated;

-- Verifikasi publik: siapa pun yang punya kodenya boleh melihat isi sertifikat.
create or replace function public.verify_certificate(p_code text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select to_jsonb(c) - 'user_id'
  from public.certificates c
  where c.code = upper(btrim(p_code))
    and upper(btrim(p_code)) ~ '^SLR-[0-9A-F]{5}-[0-9A-F]{5}$';
$$;
revoke all on function public.verify_certificate(text) from public;
grant execute on function public.verify_certificate(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Komunitas: foto profil dan masukan pengguna
-- ---------------------------------------------------------------------------
-- Foto profil: gambar kecil (sudah dipotong di peramban) sebagai data URL.
-- Tabelnya hanya bisa dibaca pemilik akun (RLS profil); orang lain melihatnya lewat
-- leaderboard_v2 di bawah, itu pun bila avatar_public menyala.
alter table public.profiles add column if not exists avatar text;
alter table public.profiles drop constraint if exists profiles_avatar_valid;
alter table public.profiles add constraint profiles_avatar_valid check (
  avatar is null or (char_length(avatar) <= 80000 and avatar ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$')
);
grant update (avatar) on public.profiles to authenticated;

-- Papan peringkat v2: tiap orang punya nomor sendiri. XP sama diurutkan dari yang
-- lebih dulu mencapainya. Foto hanya ikut bila pemiliknya mengizinkan (avatar_public).
-- Baris tepat di atas pemanggil ikut dikirim, untuk target "XP lagi untuk menyalip".
alter table public.profiles add column if not exists avatar_public boolean not null default false;
grant update (avatar_public) on public.profiles to authenticated;

create or replace function public.leaderboard_v2(p_limit integer default 20)
returns table (rank bigint, name text, earned integer, avatar text, seed text, is_me boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with totals as (
    select e.user_id, sum(e.amount)::integer as earned, max(e.created_at) filter (where e.amount > 0) as reached
      from public.xp_events e
     group by e.user_id
  ), ranked as (
    select p.id,
           coalesce(nullif(trim(p.full_name), ''), 'Pelajar') as full_name,
           t.earned,
           case when p.avatar_public then p.avatar end as avatar,
           row_number() over (order by t.earned desc, t.reached, p.id) as rnk
      from totals t
      join public.profiles p on p.id = t.user_id
     where t.earned > 0
  ), me as (
    select r.rnk from ranked r where r.id = (select auth.uid())
  )
  select r.rnk,
         split_part(r.full_name, ' ', 1)
           || case when split_part(r.full_name, ' ', 2) <> '' then ' ' || left(split_part(r.full_name, ' ', 2), 1) || '.' else '' end,
         r.earned,
         r.avatar,
         left(md5('selaras-avatar:' || r.id::text), 10),
         r.id = (select auth.uid())
    from ranked r
   where r.rnk <= least(greatest(p_limit, 1), 50)
      or r.rnk between (select me.rnk - 1 from me) and (select me.rnk from me)
   order by r.rnk;
$$;
revoke all on function public.leaderboard_v2(integer) from public, anon;
grant execute on function public.leaderboard_v2(integer) to authenticated;

-- Masukan pengguna. Ditulis dan dibaca hanya lewat fungsi di bawah.
create table if not exists public.feedback (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  topic      text not null check (topic in ('saran', 'materi', 'bug', 'lainnya')),
  message    text not null check (char_length(message) between 10 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists feedback_user_idx on public.feedback (user_id, created_at desc);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;

-- Kirim masukan: maksimal 5 per akun dalam 24 jam.
create or replace function public.send_feedback(p_topic text, p_message text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_msg text := trim(regexp_replace(coalesce(p_message, ''), '[\x01-\x08\x0B-\x1F\x7F]', '', 'g'));
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  if char_length(v_msg) < 10 or char_length(v_msg) > 1000 then raise exception 'feedback length'; end if;
  perform pg_advisory_xact_lock(hashtext('feedback:' || v_uid::text));
  if (select count(*) from public.feedback where user_id = v_uid and created_at > now() - interval '24 hours') >= 5 then
    raise exception 'feedback limit';
  end if;
  insert into public.feedback (user_id, topic, message) values (v_uid, p_topic, v_msg);
end;
$$;
revoke all on function public.send_feedback(text, text) from public, anon;
grant execute on function public.send_feedback(text, text) to authenticated;

-- Daftar masukan untuk halaman #/admin.
create or replace function public.admin_list_feedback()
returns table (id bigint, full_name text, topic text, message text, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  return query
  select f.id, p.full_name, f.topic, f.message, f.created_at
    from public.feedback f
    left join public.profiles p on p.id = f.user_id
   order by f.created_at desc
   limit 100;
end;
$$;
revoke all on function public.admin_list_feedback() from public, anon;
grant execute on function public.admin_list_feedback() to authenticated;
