-- ===========================================================================
-- Patch Sertifikat: satu sertifikat per level Excel, satu per materi SQL dan
-- Supply Chain, ditambah "Tamat Excel", "Tamat SQL", dan "Tamat Supply Chain".
-- Jalankan di Supabase > SQL Editor. Aman dijalankan berulang.
--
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

-- Ekspor data pribadi ikut menyertakan sertifikat.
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
    'certificates', coalesce((select jsonb_agg(to_jsonb(c) - 'user_id' order by issued_at) from public.certificates c where c.user_id = v_uid), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;
