-- CapsuleMe: penilaian (1-5) dan harapan dari penerima dan pengirim. Tabel baru, tidak mengubah data lama.
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  dedupe_key text not null unique,          -- satu per surat (penerima) atau satu per hari (pengirim)
  role text not null check (role in ('penerima','pengirim')),
  rating smallint not null check (rating between 1 and 5),
  wish text,
  allow_public boolean not null default false,
  display_name text,
  sender_id uuid references public.senders(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
revoke all on public.feedback from public, anon, authenticated;
grant all on public.feedback to service_role;

-- ROLLBACK (menghapus semua penilaian): drop table public.feedback;
