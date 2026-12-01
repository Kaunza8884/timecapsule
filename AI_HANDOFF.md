# AI Handoff — CapsuleMe

Dokumen serah terima antar-agent (Claude Code → OpenAI Codex) sesuai aturan global KBG.
Entri terbaru di atas.

---

## 2026-12-01 — Penyesuaian server ke skema database asli (Bagian A + B)

**Status review Codex:** PENDING CODEX REVIEW
**Status deployment:** NOT DEPLOYED (menunggu persetujuan owner)
**Aplikasi & modul:** CapsuleMe — Netlify Functions (`create-capsule`, `get-capsule`, `send-due-emails`), sedikit `src/App.js.jsx`.

### Tujuan
Membuat penyimpanan capsule ke server, link penerima, potongan token, dan email jatuh tempo benar-benar bekerja dengan tabel Supabase yang ada di produksi.

### Masalah awal
Kode server ditulis untuk skema yang tidak pernah ada di database:

| Dipakai kode lama | Skema asli `public.capsules` |
|---|---|
| `id` teks `Date.now()-xxxx` | `id uuid` (default `gen_random_uuid()`) |
| `recipient_name` | `to_name text NOT NULL` |
| `from_name`, `company`, `slug`, `recipient_url`, `status`, `sent_at`, `sender_avatar` | tidak ada |
| — (tidak dikirim) | `recipient_type text NOT NULL` |
| `status='scheduled'/'sent'` | `is_sent boolean default false` |

Akibatnya setiap insert gagal (`column capsules.slug does not exist`, dll.), sehingga capsule tidak pernah tersimpan di server. Token dipotong dengan PATCH `credits_used` manual tanpa mencatat `sender_token_log`.

### Perubahan database (sudah dijalankan owner-approved, 2026-12-01, SQL Editor Supabase proyek `sfgsneffnyjkjusgwakm`)
```sql
alter table public.capsules
  add column if not exists from_name text,
  add column if not exists company text,
  add column if not exists sender_avatar text;
```
Aditif, nullable, tanpa perubahan data. Rollback:
```sql
alter table public.capsules drop column if exists from_name, drop column if exists company, drop column if exists sender_avatar;
```
Tidak ada CHECK constraint / trigger di `capsules`. FK: `sender_id → senders(id) ON DELETE CASCADE`.

### Solusi
**`netlify/functions/create-capsule.js`**
- Validasi kode lewat RPC `check_sender_code` (status approved, aktif, masa berlaku, sisa).
- Tolak lebih awal bila `sisa < jumlah penerima` (402).
- `id` = `crypto.randomUUID()` dibuat di server agar lampiran bisa diunggah ke folder `<id>/` sebelum insert.
- Insert ke kolom asli: `id, sender_id, to_name, recipient_email (email/WA/null), recipient_type (whitelist, default personal), theme, message, open_at (ISO), is_sent=false, from_name, company, sender_avatar`.
- Bila insert gagal karena kolom opsional belum ada → retry tanpa `from_name/company/sender_avatar`.
- Token: RPC `use_sender_credit` per penerima (memotong 1 token + insert `sender_token_log`). Bila RPC menolak → capsule yang belum terpotong dihapus, lampiran dibersihkan.
- Respons: `{ ok, sisa, total, used, capsules:[{ id, slug:id, recipient_url: SITE_URL/untuk/<id> }] }`.

**`netlify/functions/get-capsule.js`**
- Parameter `slug` (kompatibel dengan frontend) diperlakukan sebagai `id`; bukan uuid → 404 tanpa query DB.
- `select=*,senders(name,company)` untuk nama/perusahaan cadangan.
- **Tidak lagi mengembalikan kontak penerima** (`email`) ke publik.
- Lampiran: list + signed URL (6 jam) dari bucket privat `capsule-images`.

**`netlify/functions/send-due-emails.js`**
- Query `or=(is_sent.is.null,is_sent.eq.false)&open_at=lte.now&recipient_email=like.*@*` + embed `senders`.
- Setelah terkirim: `PATCH is_sent=true`.
- Link `SITE_URL/untuk/<id>`; nama/perusahaan di-HTML-escape (sebelumnya rentan injeksi HTML ke email).
- `SITE_URL` sekarang wajib.

**`src/App.js.jsx`**
- `from` capsule: isian "Namamu" → nama akun dari `sessionStorage.capsuleme_sender` → "Pengirim".
- Frontend lain tidak berubah: `send()` sudah menyimpan `slug`/`recipientUrl` dari respons server; `slugOf(c)` memakai `c.slug`.

### Dampak ke modul lain
- Link penerima berubah format menjadi `/untuk/<uuid>`. Link contoh lama (`/untuk/siti-2`) tetap bekerja dari data demo lokal; server menjawab 404.
- Capsule lama di localStorage (tanpa `slug` server) tetap tampil dan bisa dipratinjau lokal.
- Panel admin belum memakai data asli (masih demo) — tidak terdampak.

### Dampak ke database/API
- 3 kolom baru (di atas). Storage bucket `capsule-images` (privat) dibuat otomatis oleh server pada unggahan lampiran pertama.
- Respons `get-capsule` tidak lagi berisi `email`.

### Tes yang sudah dijalankan
- `node --check` semua fungsi: OK.
- Uji fungsi dengan Supabase tiruan yang meniru skema asli + salinan logika `check_sender_code` / `use_sender_credit`: **22/22 PASS** (email, WA, kontak kosong, fallback nama, uuid & link, riwayat token, lampiran + bucket otomatis, kontak tidak bocor, 404 link lama, rollback saat RPC token menolak / insert gagal / unggah gagal, kode salah, pending, token habis, tanggal tidak valid, email jatuh tempo + escape + tidak kirim ulang).
- `npm run build`: Compiled successfully. ESLint `src/App.js.jsx`: bersih.

### Tes yang belum
- Uji end-to-end di produksi (Supabase + Storage asli): kirim capsule (email/WA/kosong), buka link dari perangkat lain, lampiran, `sender_token_log`, email jatuh tempo (butuh `RESEND_API_KEY`, `EMAIL_FROM` di Netlify — belum diatur).
- Pemanggilan Storage API (create bucket, upload, list, sign) belum pernah dijalankan ke proyek asli.

### Risiko & keterbatasan
1. `use_sender_credit` membaca lalu meng-update `credits_used` tanpa `FOR UPDATE` → dua kiriman bersamaan bisa melewati batas sisa 1 token (race). Usul: `SELECT ... FOR UPDATE` atau `UPDATE ... WHERE credits - credits_used > 0 RETURNING`.
2. Urutan insert-lalu-potong-token: bila fungsi crash di antara keduanya, capsule bisa tersimpan tanpa potongan token.
3. `get-capsule` mengembalikan isi pesan meskipun capsule belum waktunya dibuka (perilaku lama); penyembunyian hanya di frontend.
4. Banyak penerima dalam satu request: bila token habis di tengah, penerima yang sudah terpotong tetap tersimpan (respons 402 dengan `saved`). Frontend saat ini selalu 1 penerima.
5. Kode akses dikirim dari `sessionStorage` frontend pada setiap pembuatan capsule (tidak ada sesi server).

### Commit / branch
Belum di-commit. Branch `main`, repo `Kaunza8884/timecapsule`.

### Pertanyaan untuk Codex
1. Apakah penanganan rollback di `create-capsule.js` (hapus capsule + objek Storage) sudah aman untuk semua jalur gagal?
2. Perlu atau tidak memindahkan insert + potong token ke satu fungsi database transaksional?
3. Apakah `get-capsule` sebaiknya menahan `message`/lampiran sampai `open_at` tercapai?
4. Apakah filter `recipient_email=like.*@*` di PostgREST benar dan aman?
5. Ada kebocoran data lain di respons publik?
