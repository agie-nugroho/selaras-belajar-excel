-- Patch: foto profil dan masukan pengguna (halaman #/komunitas).
-- Jalankan sekali di Supabase Dashboard → SQL Editor. Aman dijalankan ulang.

-- Foto profil: gambar kecil (sudah dipotong di peramban) sebagai data URL.
-- Hanya pemilik akun yang bisa membacanya (RLS profil).
alter table public.profiles add column if not exists avatar text;
alter table public.profiles drop constraint if exists profiles_avatar_valid;
alter table public.profiles add constraint profiles_avatar_valid check (
  avatar is null or (char_length(avatar) <= 80000 and avatar ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$')
);
grant update (avatar) on public.profiles to authenticated;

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

-- Unduh data saya: sertakan masukan (foto ikut lewat baris profil).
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
