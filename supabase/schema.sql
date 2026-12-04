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

  if p_plan = 'bulanan' then v_days := 30;  v_amount := 29000;
  elsif p_plan = 'selamanya' then v_days := null; v_amount := 129000;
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
-- 3b. Pembayaran sungguhan lewat Midtrans
-- ---------------------------------------------------------------------------
-- Alur: Edge Function "midtrans-create" membuat baris order (harga ditentukan
-- server, bukan peramban) lalu meminta Snap redirect URL ke Midtrans. Setelah
-- pengguna membayar, Midtrans memanggil Edge Function "midtrans-webhook" yang
-- memeriksa tanda tangan dan status ke API Midtrans, lalu memanggil
-- apply_midtrans_status(). Hanya service_role yang bisa menjalankan fungsi itu.

-- Mode uji dimatikan: tanpa ini pengguna yang masuk bisa memanggil
-- activate_test_plan() sendiri dan mendapat paket berbayar gratis.
update public.app_settings set value = 'false'::jsonb where key = 'test_payments';

-- Paket: 'bulanan' (akses 30 hari) dan 'selamanya' (sekali bayar, plan_until null).
-- 'tahunan' tidak dijual lagi, tetap diterima untuk akun lama yang memilikinya.
alter table public.profiles drop constraint if exists profiles_plan_check;
alter table public.profiles add constraint profiles_plan_check
  check (plan in ('free', 'bulanan', 'tahunan', 'selamanya'));

create table if not exists public.orders (
  id              text primary key check (char_length(id) between 8 and 50),
  user_id         uuid not null references auth.users (id) on delete cascade,
  plan            text not null check (plan in ('bulanan', 'selamanya')),
  amount          integer not null check (amount > 0),
  status          text not null default 'pending'
                  check (status in ('pending', 'paid', 'failed', 'expired', 'refunded')),
  redirect_url    text,
  payment_type    text,
  transaction_id  text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  paid_at         timestamptz
);
alter table public.orders drop constraint if exists orders_plan_check;
alter table public.orders add constraint orders_plan_check check (plan in ('bulanan', 'selamanya'));
create index if not exists orders_user_created_idx on public.orders (user_id, created_at desc);

alter table public.orders enable row level security;

drop policy if exists "order: baca milik sendiri" on public.orders;
create policy "order: baca milik sendiri" on public.orders
  for select to authenticated using ((select auth.uid()) = user_id);

-- Peramban hanya boleh membaca; membuat dan mengubah order hanya lewat server.
revoke all on public.orders from anon, authenticated;
grant select (id, plan, amount, status, redirect_url, payment_type, created_at, paid_at) on public.orders to authenticated;

create or replace function public.apply_midtrans_status(
  p_order_id text, p_status text, p_amount integer, p_payment_type text, p_transaction_id text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  o       public.orders;
  v_days  integer;
  v_prof  public.profiles;
  v_base  timestamptz;
begin
  if p_status not in ('pending', 'paid', 'failed', 'expired', 'refunded') then
    raise exception 'bad status';
  end if;

  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'unknown order'; end if;
  if p_amount is distinct from o.amount then raise exception 'amount mismatch'; end if;

  -- Notifikasi bisa datang berulang atau tidak berurutan: order yang sudah lunas
  -- hanya boleh berubah menjadi refund, dan refund bersifat final.
  if o.status = 'refunded' or (o.status = 'paid' and p_status <> 'refunded') or o.status = p_status then
    return o.status;
  end if;

  update public.orders
     set status = p_status,
         payment_type = coalesce(p_payment_type, payment_type),
         transaction_id = coalesce(p_transaction_id, transaction_id),
         paid_at = case when p_status = 'paid' then now() else paid_at end,
         updated_at = now()
   where id = o.id;

  v_days := 30;
  select * into v_prof from public.profiles where id = o.user_id for update;

  if p_status = 'paid' then
    if o.plan = 'selamanya' then
      update public.profiles set plan = 'selamanya', plan_until = null where id = o.user_id;
    elsif v_prof.plan <> 'selamanya' then
      -- Akses 30 hari ditambahkan setelah masa aktif yang masih berjalan.
      -- (Pemilik paket selamanya tidak berubah apa-apa.)
      v_base := case when v_prof.plan <> 'free' and v_prof.plan_until > now() then v_prof.plan_until else now() end;
      update public.profiles
         set plan = case when v_prof.plan = 'tahunan' and v_prof.plan_until > now() then 'tahunan' else o.plan end,
             plan_until = v_base + make_interval(days => v_days)
       where id = o.user_id;
    end if;
    insert into public.payments (user_id, plan, amount, status) values (o.user_id, o.plan, o.amount, 'paid');
  elsif p_status = 'refunded' and o.status = 'paid' then
    if o.plan = 'selamanya' then
      update public.profiles set plan = 'free', plan_until = null
       where id = o.user_id and plan = 'selamanya';
    elsif v_prof.plan <> 'selamanya' then
      update public.profiles
         set plan_until = plan_until - make_interval(days => v_days),
             plan = case when plan_until - make_interval(days => v_days) > now() then plan else 'free' end
       where id = o.user_id;
    end if;
    insert into public.payments (user_id, plan, amount, status) values (o.user_id, o.plan, -o.amount, 'refunded');
  end if;

  return p_status;
end;
$$;

revoke all on function public.apply_midtrans_status(text, text, integer, text, text) from public, anon, authenticated;
grant execute on function public.apply_midtrans_status(text, text, integer, text, text) to service_role;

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
                            where u.user_id = v_uid and u.key = pi.key and u.kind = 'solution' and u.cost > 0)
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
  v_cost integer;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  if p_kind = 'hint' then v_cost := 5;
  elsif p_kind = 'solution' then v_cost := 15;
  else raise exception 'unknown kind';
  end if;
  if not exists (select 1 from public.point_items where key = p_key and key like 'ex:%') then
    raise exception 'unknown item';
  end if;
  -- Satu transaksi per pengguna pada satu waktu, supaya saldo tidak terpakai dua kali.
  perform pg_advisory_xact_lock(hashtext(v_uid::text));
  if exists (select 1 from public.unlocks where user_id = v_uid and key = p_key and kind = p_kind) then
    return public.points_state(v_uid);
  end if;
  -- Latihan yang sudah selesai boleh dilihat kuncinya tanpa biaya.
  if exists (select 1 from public.xp_events where user_id = v_uid and key = p_key) then
    v_cost := 0;
  elsif ((public.points_state(v_uid) ->> 'balance')::integer) < v_cost then
    raise exception 'insufficient points';
  end if;
  insert into public.unlocks (user_id, key, kind, cost) values (v_uid, p_key, p_kind, v_cost);
  return public.points_state(v_uid);
end;
$$;

-- Peringkat berdasarkan total XP yang pernah didapat (dasar level 1-10).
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

-- Daftar item yang bernilai XP: (pelajaran, jumlah latihan, jumlah soal kuis), dari js/data/lessons.js.
insert into public.point_items (key, amount)
select 'ex:' || l.id || ':' || i, 20 from (values
  ('antarmuka', 1, 3),
  ('input-data', 1, 3),
  ('rumus-dasar', 2, 3),
  ('referensi-sel', 2, 3),
  ('fungsi-dasar', 4, 3),
  ('format-sel', 1, 3),
  ('urut-filter', 0, 3),
  ('logika-if', 3, 3),
  ('fungsi-kondisional', 4, 3),
  ('fungsi-teks', 4, 3),
  ('tanggal-waktu', 4, 3),
  ('vlookup', 2, 3),
  ('excel-table', 0, 3),
  ('cf-validasi', 1, 3),
  ('grafik', 0, 3),
  ('index-match', 2, 3),
  ('xlookup', 3, 3),
  ('dynamic-array', 4, 3),
  ('sumproduct', 3, 3),
  ('error-handling', 2, 3),
  ('let-lambda', 1, 3),
  ('pivottable', 0, 3),
  ('power-query', 0, 3)
) as l(id, n_ex, n_q), generate_series(0, l.n_ex - 1) as i
union all
select 'q:' || l.id || ':' || i, 10 from (values
  ('antarmuka', 1, 3),
  ('input-data', 1, 3),
  ('rumus-dasar', 2, 3),
  ('referensi-sel', 2, 3),
  ('fungsi-dasar', 4, 3),
  ('format-sel', 1, 3),
  ('urut-filter', 0, 3),
  ('logika-if', 3, 3),
  ('fungsi-kondisional', 4, 3),
  ('fungsi-teks', 4, 3),
  ('tanggal-waktu', 4, 3),
  ('vlookup', 2, 3),
  ('excel-table', 0, 3),
  ('cf-validasi', 1, 3),
  ('grafik', 0, 3),
  ('index-match', 2, 3),
  ('xlookup', 3, 3),
  ('dynamic-array', 4, 3),
  ('sumproduct', 3, 3),
  ('error-handling', 2, 3),
  ('let-lambda', 1, 3),
  ('pivottable', 0, 3),
  ('power-query', 0, 3)
) as l(id, n_ex, n_q), generate_series(0, l.n_q - 1) as i
on conflict (key) do update set amount = excluded.amount;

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
    'orders',   coalesce((select jsonb_agg(jsonb_build_object('id', id, 'plan', plan, 'amount', amount, 'status', status, 'payment_type', payment_type, 'at', created_at, 'paid_at', paid_at) order by created_at) from public.orders where user_id = v_uid), '[]'::jsonb)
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
