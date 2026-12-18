-- Patch 18 Des 2026: dashboard admin di #/admin.
-- Jalankan sekali di Supabase > SQL Editor, lalu daftarkan akun admin:
--   insert into public.admins (user_id)
--   select id from auth.users where email = '<email admin>' and email_confirmed_at is not null;
--
-- Halaman #/admin memanggil fungsi di bawah. Setiap fungsi memeriksa sendiri
-- bahwa pemanggilnya ada di tabel admins, jadi menemukan halamannya saja
-- tidak cukup untuk menyetujui pesanan.

create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Daftar pesanan. p_scope: 'open' (menunggu dicek + belum dibayar) atau 'done' (sisanya).
create or replace function public.admin_list_orders(p_scope text default 'open')
returns table (
  id text, email text, name text, plan text, amount integer, unique_code integer,
  status text, note text, created_at timestamptz, claimed_at timestamptz, paid_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  return query
  select o.id, u.email::text, p.full_name, o.plan, o.amount, o.unique_code,
         o.status, o.note, o.created_at, o.claimed_at, o.paid_at
    from public.orders o
    join auth.users u on u.id = o.user_id
    left join public.profiles p on p.id = o.user_id
   where case when p_scope = 'open'
              then o.status = 'awaiting'
                or (o.status = 'pending' and o.created_at > now() - interval '60 minutes')
              else o.status in ('paid', 'rejected', 'refunded')
                or (o.status = 'pending' and o.created_at <= now() - interval '60 minutes')
                or o.status = 'expired'
         end
   order by (o.status = 'awaiting') desc, coalesce(o.claimed_at, o.created_at) desc
   limit 100;
end;
$$;
revoke all on function public.admin_list_orders(text) from public, anon;
grant execute on function public.admin_list_orders(text) to authenticated;

create or replace function public.admin_confirm_order(p_order_id text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  return public.confirm_order(p_order_id);
end;
$$;
revoke all on function public.admin_confirm_order(text) from public, anon;
grant execute on function public.admin_confirm_order(text) to authenticated;

create or replace function public.admin_reject_order(p_order_id text, p_note text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  return public.reject_order(p_order_id, p_note);
end;
$$;
revoke all on function public.admin_reject_order(text, text) from public, anon;
grant execute on function public.admin_reject_order(text, text) to authenticated;
