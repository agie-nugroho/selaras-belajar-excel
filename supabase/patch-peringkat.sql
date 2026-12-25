-- Jalankan sekali di Supabase: SQL Editor > New query > tempel > Run.
-- Aman dijalankan ulang. Butuh patch-komunitas.sql (kolom profiles.avatar) lebih dulu.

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
