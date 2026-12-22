-- Patch 22 Des 2026: testimoni pengguna.
-- Jalankan sekali di Supabase > SQL Editor. Aman dijalankan ulang.
-- Butuh patch-sertifikat.sql (tabel certificates) dan patch-admin.sql (is_admin).
--
-- Alur: pengguna yang sudah punya minimal satu sertifikat menulis testimoni di
-- #/komunitas. Testimoni baru tersembunyi sampai admin menekan Tampilkan di
-- #/admin (tab Testimoni). Yang tampil di beranda hanya nama singkat
-- ("Rina S."), pekerjaan bila diisi, dan isi testimoni. Satu testimoni per
-- akun; mengubahnya menyembunyikannya lagi sampai ditinjau ulang.

create table if not exists public.testimonials (
  id          bigint generated always as identity primary key,
  user_id     uuid not null unique references auth.users (id) on delete cascade,
  role        text check (role is null or char_length(role) <= 60),
  message     text not null check (char_length(message) between 20 and 300),
  approved    boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.testimonials enable row level security;
revoke all on public.testimonials from anon, authenticated;

-- Kirim atau ubah testimoni sendiri.
create or replace function public.send_testimonial(p_message text, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := auth.uid();
  v_msg  text := trim(regexp_replace(coalesce(p_message, ''), '[\x01-\x1F\x7F]', ' ', 'g'));
  v_role text := nullif(trim(regexp_replace(coalesce(p_role, ''), '[\x01-\x1F\x7F]', ' ', 'g')), '');
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  if char_length(v_msg) < 20 or char_length(v_msg) > 300 then raise exception 'testimonial length'; end if;
  if v_role is not null and char_length(v_role) > 60 then raise exception 'testimonial length'; end if;
  if not exists (select 1 from public.certificates c where c.user_id = v_uid) then
    raise exception 'testimonial needs certificate';
  end if;
  insert into public.testimonials (user_id, role, message)
  values (v_uid, v_role, v_msg)
  on conflict (user_id) do update
     set role = excluded.role, message = excluded.message, approved = false, updated_at = now();
end;
$$;
revoke all on function public.send_testimonial(text, text) from public, anon;
grant execute on function public.send_testimonial(text, text) to authenticated;

-- Testimoni milik sendiri (untuk mengisi ulang form).
create or replace function public.my_testimonial()
returns table (role text, message text, approved boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select t.role, t.message, t.approved from public.testimonials t where t.user_id = (select auth.uid());
$$;
revoke all on function public.my_testimonial() from public, anon;
grant execute on function public.my_testimonial() to authenticated;

-- Testimoni yang sudah disetujui, untuk beranda. Boleh dibaca tamu.
create or replace function public.public_testimonials()
returns table (name text, role text, message text)
language sql
stable
security definer
set search_path = ''
as $$
  select split_part(n.full_name, ' ', 1)
           || case when split_part(n.full_name, ' ', 2) <> '' then ' ' || left(split_part(n.full_name, ' ', 2), 1) || '.' else '' end,
         t.role,
         t.message
    from public.testimonials t
    cross join lateral (
      select coalesce(nullif(trim(p.full_name), ''), 'Pelajar') as full_name
        from public.profiles p where p.id = t.user_id
    ) n
   where t.approved
   order by t.updated_at desc
   limit 6;
$$;
revoke all on function public.public_testimonials() from public;
grant execute on function public.public_testimonials() to anon, authenticated;

-- Daftar untuk #/admin.
create or replace function public.admin_list_testimonials()
returns table (id bigint, full_name text, role text, message text, approved boolean, updated_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  return query
  select t.id, p.full_name, t.role, t.message, t.approved, t.updated_at
    from public.testimonials t
    left join public.profiles p on p.id = t.user_id
   order by t.approved, t.updated_at desc
   limit 100;
end;
$$;
revoke all on function public.admin_list_testimonials() from public, anon;
grant execute on function public.admin_list_testimonials() to authenticated;

create or replace function public.admin_set_testimonial(p_id bigint, p_approved boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  update public.testimonials set approved = coalesce(p_approved, false) where id = p_id;
end;
$$;
revoke all on function public.admin_set_testimonial(bigint, boolean) from public, anon;
grant execute on function public.admin_set_testimonial(bigint, boolean) to authenticated;
