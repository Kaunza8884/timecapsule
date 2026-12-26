-- CapsuleMe: tutup akses publik ke database + kolom amplop.
-- JALANKAN BAGIAN 2 SETELAH versi aplikasi yang login lewat server sudah online,
-- karena versi lama membaca tabel senders langsung dari browser.

-- BAGIAN 1 (aman kapan saja): kolom gaya amplop dan petunjuk untuk penerima. Boleh kosong, data lama tidak berubah.
alter table public.capsules
  add column if not exists envelope text,
  add column if not exists teaser text;

-- BAGIAN 2: hanya server (service_role) yang boleh membaca/menulis tabel dan memanggil fungsi.
begin;
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
-- Tabel dan fungsi baru juga tertutup secara bawaan.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
commit;

-- ROLLBACK darurat (membuka lagi jalur login versi lama; data pengirim kembali terbuka):
-- grant select, insert on public.senders to anon;
-- grant execute on function public.check_sender_code(text) to anon;
