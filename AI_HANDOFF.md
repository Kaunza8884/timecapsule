# AI Handoff — CapsuleMe

Dokumen serah terima antar-agent (Claude Code → OpenAI Codex) sesuai aturan global KBG.
Entri terbaru di atas.

---

## LANJUTKAN DARI SINI (per 2026-12-26, setelah rilis)
Status: PRODUCTION (commit `21637b9`), PENDING CODEX REVIEW. SQL Bagian 1 dan 2 sudah dijalankan di Supabase.
- Sebelum: anon membaca `senders` 5 baris, `access_codes` 1 baris. Sesudah: enam tabel yang dicek dan `check_sender_code` membalas 401 untuk anon.
- Izin awal (untuk rollback penuh): anon dan authenticated punya ALL pada semua tabel public dan EXECUTE pada semua fungsi public; RLS aktif di semua tabel.
- Teruji online: kode/sandi salah ditolak, panel owner tanpa sesi ditolak, capsule tak dikenal 404.
- Belum teruji online: login kode asli, panel owner, kirim capsule, foto di Storage asli.
- 2026-12-27: `sender-profile` (baru) menyimpan logo pengirim di `senders.avatar` (SQL `database/2026-12-27-logo-pengirim.sql`, sudah dijalankan). null = belum pernah dipasang, "" = dihapus. Nama pengirim dan perusahaan terisi dari akun. Uji fungsi 63/63. Login kode asli dan bantuan AI sudah berhasil dicoba owner online.
- Untuk Codex: periksa validasi avatar, akses hanya lewat kode akses (siapa pun pemegang kode bisa mengganti logo akun itu), dan tidak ada pembatas percobaan kode.
Berikutnya: uji owner, ganti 5 kode akses, review Codex, `ANTHROPIC_API_KEY` (opsional), domain sendiri, paket Supabase, lalu pindah ke Cloudflare. Situs Netlify tetap hidup sebagai pengalih link lama.

---

## 2026-12-26 — Panel owner, penutupan akses publik database, pilihan amplop

**Status review Codex:** PENDING CODEX REVIEW (hak akses, token, API, database)
**Status deployment:** NOT DEPLOYED

### Masalah
- Tabel `senders` terbaca publik: HEAD `count=exact` dengan anon key mengembalikan 5 baris (kode akses, email, WA terbuka). `access_codes` juga terbaca (1 baris).
- Form pengajuan insert langsung dari browser (policy `WITH CHECK (true)`), sehingga pengunjung diduga bisa mengisi sendiri `status`/`credits`/`access_code`.
- Persetujuan pengirim dan tambah token hanya bisa lewat SQL Editor.

### Solusi
- `netlify/lib/shared.js`: klien Supabase server + sesi owner (HMAC-SHA256, 8 jam, kunci dari `ADMIN_PASSWORD`; ganti sandi = semua sesi batal).
- `admin-login`: mengembalikan token sesi. `admin-senders` (baru): `list | approve | reject | add_tokens | set_active`, sesi diperiksa tiap permintaan, token 1–1000, memakai RPC `approve_sender` / `add_sender_credits`.
- `sender-login` dan `request-access` (baru): menggantikan akses langsung browser ke Supabase. `src/supabaseClient.js` tidak lagi dipakai.
- `src/App.js.jsx`: tab Pengirim di panel owner; pemilih 8 gaya amplop dengan saran dari tema + tipe penerima.
- `create-capsule`/`get-capsule`: kolom opsional `envelope` (whitelist, bawaan `klasik`); kolom opsional yang belum ada dilepas satu per satu.
- Isi pesan ditahan server: `get-capsule` mengembalikan `locked`, `now`, `teaser`, `peek` (jumlah kata/foto), tanpa `message` dan URL foto sebelum `open_at`. Klien memakai jam server dan meminta ulang tiap 3 detik saat hitung mundur habis.
- Halaman tunggu: amplop tersegel, hitung hari, kemajuan, petunjuk pengirim (kolom opsional `teaser`, maks. 140 huruf), pengingat kalender (Google/ICS).
- `generate-message` (baru): bantuan tulis AI lewat server (`@anthropic-ai/sdk`, `claude-haiku-5-5`), butuh `ANTHROPIC_API_KEY`; hanya untuk kode akses aktif; batas 5/hari (WIB) per pengirim di memori (best effort, bukan batas biaya).
- Galat unggah foto dan AI memakai sebab + kode; kotak sukses mengajak pengirim membagikan link sendiri.
- SQL: `database/2026-12-26-tutup-akses-publik.sql` (kolom `envelope`, `teaser`). Bagian 2 dijalankan SETELAH deploy. Rollback ada di berkas.

### Tes
- 52/52 uji fungsi (Supabase tiruan): isi pesan tidak bocor saat terkunci, sesi palsu/kedaluwarsa, batas token, persetujuan ganda, injeksi filter id, pengajuan yang mencoba menyetujui diri, amplop.
- UI di build lokal + fungsi asli + Supabase tiruan. Build dan ESLint bersih.
- Belum: Supabase asli, termasuk isi fungsi `approve_sender` (belum dibaca; hanya tanda tangannya yang diketahui).

### Risiko
1. Tidak ada pembatas jumlah percobaan login, hanya jeda 600 ms.
2. Persetujuan ganda yang benar-benar bersamaan bergantung pada `approve_sender`.
3. Kode akses pengirim yang ada mungkin sudah pernah terbaca orang luar; pertimbangkan mengganti kode.
4. Tab Dashboard/Capsule/Moderasi masih data contoh (sekarang diberi keterangan).
5. Login pengirim tidak lagi berjalan di `npm start` (butuh fungsi server).

### Pertanyaan untuk Codex
1. Apakah skema sesi owner di `shared.js` aman? 2. Apakah SQL Bagian 2 menutup semua jalur anon tanpa memutus service_role? 3. Perlukah pembatas percobaan login tersimpan di database?

---

## 2026-12-01 — Penyesuaian server ke skema database asli (Bagian A + B)

**Status review Codex:** PENDING CODEX REVIEW
**Status deployment:** PRODUCTION (commit 7b53466)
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

## 2026-12-27 — Penilaian, harapan, dan ajakan mendaftar (PENDING CODEX REVIEW)

- **Tujuan:** penerima dan pengirim bisa memberi 1-5 bintang dan menulis harapan; penerima bisa mendaftar jadi pengirim.
- **Database:** tabel baru `public.feedback` (`database/2026-12-27-penilaian.sql`), RLS aktif, hanya `service_role`. Jalankan SQL sebelum kodenya online. Rollback ada di berkas SQL (menghapus semua penilaian).
- **API baru:** `submit-feedback` (penerima lewat id surat yang sudah terbuka, pengirim lewat kode akses; satu per surat atau satu per hari WIB, kiriman ulang memperbarui) dan `admin-feedback` (wajib sesi owner).
- **API diubah:** `request-access` menandai catatan dengan "[Dari penerima surat]" bila `asal` = "surat".
- **UI (`src/App.js.jsx`):** `FeedbackCard` di surat yang sudah dibuka dan di Beranda pengirim, tab owner Penilaian, alamat `/daftar`.
- **Tes:** 79/79 uji fungsi lokal, build, dan alur penuh di browser ukuran HP dengan data uji. Belum diuji dengan Supabase asli.
- **Keterbatasan:** siapa pun yang memegang link surat terbuka bisa menilai atau mengubah penilaian surat itu. Izin "boleh ditampilkan" baru disimpan; belum ada halaman publik.
- **Untuk Codex:** periksa upsert `on_conflict=dedupe_key`, validasi `slug`, dan hak akses tabel.

### Aturan token (rilis yang sama, PENDING CODEX REVIEW)
- Pendaftaran pertama 5 token gratis (isian awal di panel owner, tetap disetujui manual), berikutnya Rp 1.000 per token: `FREE_TOKENS` dan `TOKEN_PRICE` di `src/App.js.jsx`; teks harga di `create-capsule.js` ditulis terpisah.
- `generate-message` menolak pengirim tanpa sisa token (402, `AI-TOKEN`). AI sendiri tidak memotong token, tetap 5 kali per hari.
- Panel owner menandai pengajuan dengan email/WA yang sudah punya akun disetujui. Ini hanya peringatan, bukan larangan di server.
- Pembayaran belum otomatis: owner menambah token setelah menerima uang.
- Tes: 80/80 uji lokal, build, dan tampilan ukuran HP.

## 2026-12-27 — Cegah pendaftaran ganda (PENDING CODEX REVIEW)
- `request-access`: nomor WhatsApp wajib, dinormalkan ke 62..., dan email/nomor yang sudah disetujui atau masih pending ditolak (409). Yang pernah ditolak boleh mengajukan lagi.
- Panel owner: tulisan tagihan diganti "Tanpa biaya untuk pengirim"; penambahan token oleh owner gratis.
- Tes: 89/89 uji lokal. Keterbatasan: dua kiriman tepat bersamaan masih bisa lolos (belum ada unique index), kepemilikan nomor/email belum diverifikasi, dan pesan 409 memberi tahu bahwa kontak itu terdaftar.

## 2026-12-27 — Domain capsuleme.id
- Domain capsuleme.id (utama) dan www (dialihkan) tersambung ke Netlify lewat DNS Rumahweb: A `@` 75.2.60.5, CNAME `www` capsuleme.netlify.app. HTTPS aktif; capsuleme.netlify.app tetap hidup.
- `SITE_URL` di Netlify menjadi `https://capsuleme.id`, sehingga link surat memakai domain baru. Teks alamat di contoh email (`src/App.js.jsx`) ikut diganti.
- Rollback: kembalikan `SITE_URL` ke `https://capsuleme.netlify.app` lalu deploy ulang.
- Tes: 89/89 uji lokal dan build. Database tidak berubah.
