-- Selaras: KOSONGKAN SEMUA AKUN (mulai dari nol)
--
-- PERMANEN dan TIDAK BISA DIBATALKAN. Menghapus SEMUA pengguna beserta profil,
-- progres, XP, item, riwayat order, dan pembayarannya (semua tabel memakai
-- "on delete cascade" ke auth.users). Pengaturan aplikasi (app_settings) dan
-- struktur tabel/fungsi tidak disentuh.
--
-- Pakai hanya selama belum ada pengguna sungguhan yang perlu dipertahankan.
--
-- Cara pakai (Supabase Dashboard → SQL Editor → New query):
--   1. Jalankan bagian "CEK DULU" dan pastikan daftarnya memang boleh dihapus.
--   2. Jalankan bagian "HAPUS".
--   3. Jalankan seluruh isi supabase/schema.sql sekali lagi supaya trigger dan
--      fungsi terbaru (on_profile_deleted, delete_orphan_self) terpasang.

-- ---------------------------------------------------------------------------
-- CEK DULU: akun yang akan terhapus
-- ---------------------------------------------------------------------------
select u.id, u.email, u.created_at, u.last_sign_in_at,
       (select string_agg(i.provider, ', ') from auth.identities i where i.user_id = u.id) as login_via,
       exists (select 1 from public.profiles p where p.id = u.id) as punya_profil
from auth.users u
order by u.created_at;

-- ---------------------------------------------------------------------------
-- HAPUS: semua akun beserta datanya
-- ---------------------------------------------------------------------------
-- begin;
-- delete from auth.users;
-- commit;
--
-- (Hapus tanda "-- " di tiga baris di atas lalu jalankan. Dibiarkan sebagai
--  komentar supaya tidak ikut terhapus bila file ini dijalankan tanpa sengaja.)

-- ---------------------------------------------------------------------------
-- CEK SESUDAH: semuanya harus 0
-- ---------------------------------------------------------------------------
-- select (select count(*) from auth.users) as users,
--        (select count(*) from public.profiles) as profiles,
--        (select count(*) from public.progress) as progress;
