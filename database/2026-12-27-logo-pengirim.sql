-- CapsuleMe: logo/foto pengirim disimpan di akun. Data lama tidak berubah.
alter table public.senders add column if not exists avatar text;

-- ROLLBACK (menghapus semua logo yang tersimpan di akun):
-- alter table public.senders drop column avatar;
