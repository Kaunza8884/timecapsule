const crypto = require("crypto");
const { missingEnv, serviceHeaders, storageHeaders } = require("../lib/shared");

const json = (statusCode, body) => ({
  statusCode,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const required = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "SITE_URL"];

// Lampiran gambar disimpan di Supabase Storage, satu folder per capsule: <id capsule>/<urutan>.<ext>
const BUCKET = "capsule-images";
const MAX_IMAGES = 4;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const IMAGE_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const RECIPIENT_TYPES = ["customer", "company", "family", "friend", "partner", "personal"];
// Kolom tambahan (migrasi 2026-12): kalau belum ada di tabel, capsule tetap disimpan tanpa kolom ini.
const OPTIONAL_COLUMNS = ["from_name", "company", "sender_avatar", "envelope", "teaser"];
// Gaya surat: id pendek berhuruf kecil. Daftar gayanya hanya ada di layar (ENVELOPES di src/App.js.jsx), supaya gaya baru tidak mengubah server.
// Layar menampilkan id yang tidak dikenalnya sebagai amplop Klasik.
const ENVELOPE_ID = /^[a-z][a-z0-9-]{1,23}$/;

function parseImages(list) {
  if (!Array.isArray(list)) return { images: [] };
  if (list.length > MAX_IMAGES) return { error: `Maksimal ${MAX_IMAGES} gambar per capsule` };
  const images = [];
  for (const item of list) {
    const match = typeof item === "string" && item.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) return { error: "Format gambar lampiran tidak didukung" };
    const buffer = Buffer.from(match[2], "base64");
    if (buffer.length > MAX_IMAGE_BYTES) return { error: "Ukuran gambar lampiran terlalu besar" };
    images.push({ type: match[1], ext: IMAGE_TYPES[match[1]], buffer });
  }
  return { images };
}

// Ubah galat Supabase Storage menjadi sebab yang bisa dipahami pengirim. Kode dipakai admin untuk melacak.
function explainUpload(failure, number) {
  const text = String(failure.detail || "").toLowerCase();
  const photo = `Foto ke-${number}`;
  if (failure.status === 0) return { code: "FOTO-KONEKSI", reason: "Server sedang tidak bisa menghubungi tempat penyimpanan foto. Coba lagi sebentar lagi." };
  if (failure.status === 413 || /maximum allowed size|too large/.test(text)) return { code: "FOTO-UKURAN", reason: `${photo} terlalu besar. Hapus atau ganti dengan foto lain.` };
  if (/mime/.test(text)) return { code: "FOTO-FORMAT", reason: `Format ${photo.toLowerCase()} tidak didukung. Pakai JPG, PNG, atau WEBP.` };
  if (/bucket not found/.test(text)) return { code: "FOTO-WADAH", reason: "Tempat penyimpanan foto di server belum siap. Hubungi admin CapsuleMe." };
  if ([401, 403].includes(failure.status) || /jwt|signature|unauthorized|row-level security/.test(text)) return { code: "FOTO-IZIN", reason: "Server belum diizinkan menyimpan foto. Hubungi admin CapsuleMe." };
  if (failure.status >= 500) return { code: `FOTO-${failure.status}`, reason: "Tempat penyimpanan foto sedang gangguan. Coba lagi beberapa menit lagi." };
  return { code: `FOTO-${failure.status}`, reason: `${photo} ditolak tempat penyimpanan. Coba foto lain, atau hubungi admin.` };
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });

  const missing = missingEnv(required); // termasuk kunci yang ada isinya tetapi bukan kunci server
  if (missing.length) return json(501, { error: "Backend belum dikonfigurasi", missing });

  let payload;
  try {
    payload = JSON.parse(event.body || "{}");
  } catch {
    return json(400, { error: "Body JSON tidak valid" });
  }

  const accessCode = String(payload.accessCode || "").trim().toUpperCase();
  if (!accessCode) return json(401, { error: "Kode akses pengirim wajib diisi" });

  const capsule = payload.capsule || {};
  const recipients = (Array.isArray(payload.recipients) ? payload.recipients : []).filter(
    (recipient) => recipient && String(recipient.name || "").trim()
  );
  if (!capsule.message || !capsule.openAt || recipients.length === 0) {
    return json(400, { error: "Data capsule belum lengkap" });
  }

  const openAt = new Date(capsule.openAt);
  if (Number.isNaN(openAt.getTime())) return json(400, { error: "Tanggal buka tidak valid" });

  const parsed = parseImages(capsule.images);
  if (parsed.error) return json(400, { error: parsed.error });
  const images = parsed.images;

  const supabaseUrl = process.env.SUPABASE_URL.replace(/\/$/, "");
  const headers = { ...serviceHeaders(), "Content-Type": "application/json" };
  const rpc = async (name, body) => {
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/${name}`, { method: "POST", headers, body: JSON.stringify(body) });
    if (!res.ok) return { ok: false, httpError: true, detail: await res.text() };
    return res.json();
  };

  // Kode akses diperiksa dengan fungsi database yang sama dengan halaman login
  // (status disetujui, aktif, masa berlaku, dan sisa token).
  const check = await rpc("check_sender_code", { p_code: accessCode });
  if (check.httpError) return json(500, { error: "Gagal memeriksa kode akses", detail: check.detail });
  if (!check || !check.ok || !check.id) {
    return json(401, { error: (check && check.error) || "Kode akses pengirim salah" });
  }
  if ((Number(check.sisa) || 0) < recipients.length) {
    return json(402, { error: "Token tidak cukup. Tambah token Rp 1.000 per surat, hubungi admin CapsuleMe.", credits: check.sisa, sisa: check.sisa, total: check.total, used: check.used, needed: recipients.length });
  }

  // Logo/foto pengirim: hanya data URL gambar kecil yang diterima.
  const avatar =
    typeof capsule.avatar === "string" &&
    /^data:image\/(png|jpeg|webp);base64,/.test(capsule.avatar) &&
    capsule.avatar.length <= 150000
      ? capsule.avatar
      : "";

  const siteUrl = process.env.SITE_URL.replace(/\/$/, "");
  const recipientType = RECIPIENT_TYPES.includes(capsule.recipientType) ? capsule.recipientType : "personal";
  const fromName = String(capsule.from || "").trim() || check.name || "Pengirim";
  const company = String(capsule.company || "").trim();

  const rows = recipients.map((recipient) => ({
    // id (uuid) dibuat di sini supaya lampiran bisa diunggah ke foldernya sebelum capsule disimpan.
    id: crypto.randomUUID(),
    sender_id: check.id,
    to_name: String(recipient.name).trim(),
    // Kontak penerima boleh email, nomor WA, atau kosong. Kontak bukan syarat penyimpanan.
    recipient_email: String(recipient.email || "").trim() || null,
    recipient_type: recipientType,
    theme: capsule.theme || "birthday",
    message: capsule.message,
    open_at: openAt.toISOString(),
    is_sent: false,
    from_name: fromName,
    company: company || null,
    sender_avatar: avatar || null,
    envelope: typeof capsule.envelope === "string" && ENVELOPE_ID.test(capsule.envelope) ? capsule.envelope : "klasik",
    teaser: String(capsule.teaser || "").trim().slice(0, 140) || null,
  }));
  const ids = rows.map((row) => row.id);

  // ── Lampiran: unggah dulu ke Storage, supaya capsule tidak tersimpan tanpa gambarnya.
  const uploaded = [];
  // Mengembalikan null kalau berhasil, atau { status, detail } kalau gagal (status 0 = tidak terhubung).
  const storagePost = async (path, type, body) => {
    try {
      const res = await fetch(`${supabaseUrl}/storage/v1/${path}`, { method: "POST", headers: { ...storageHeaders(), "Content-Type": type, "x-upsert": "true" }, body });
      return res.ok ? null : { status: res.status, detail: await res.text() };
    } catch (error) {
      return { status: 0, detail: error.message };
    }
  };
  const upload = (path, image) => storagePost(`object/${BUCKET}/${path}`, image.type, image.buffer);
  const removeUploaded = async () => {
    if (!uploaded.length) return;
    await fetch(`${supabaseUrl}/storage/v1/object/${BUCKET}`, {
      method: "DELETE",
      headers: { ...storageHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ prefixes: uploaded }),
    }).catch(() => {});
  };
  const deleteCapsules = (list) =>
    fetch(`${supabaseUrl}/rest/v1/capsules?id=in.(${list.join(",")})`, { method: "DELETE", headers }).catch(() => {});

  if (images.length) {
    let bucketChecked = false;
    for (const id of ids) {
      for (let i = 0; i < images.length; i += 1) {
        const path = `${id}/${i}.${images[i].ext}`;
        let failure = await upload(path, images[i]);
        if (failure && !bucketChecked && /bucket not found/i.test(failure.detail)) {
          // Bucket belum ada: buat sekali (privat), lalu ulangi unggahan.
          bucketChecked = true;
          const refused = await storagePost("bucket", "application/json", JSON.stringify({
            id: BUCKET,
            name: BUCKET,
            public: false,
            file_size_limit: MAX_IMAGE_BYTES,
            allowed_mime_types: Object.keys(IMAGE_TYPES),
          }));
          if (refused) console.error("create-capsule bucket", refused.status, refused.detail);
          failure = await upload(path, images[i]);
        }
        if (failure) {
          console.error("create-capsule upload", failure.status, failure.detail);
          await removeUploaded();
          const { code, reason } = explainUpload(failure, i + 1);
          return json(502, { error: "Foto belum bisa disimpan, jadi capsule belum terkirim. Token tidak dipotong.", reason, code, photoFailed: true });
        }
        uploaded.push(path);
      }
    }
  }

  // ── Simpan capsule.
  const insert = (list) =>
    fetch(`${supabaseUrl}/rest/v1/capsules`, {
      method: "POST",
      headers: { ...headers, Prefer: "return=representation" },
      body: JSON.stringify(list),
    });

  // Kolom opsional yang belum ada di tabel dilepas satu per satu, kolom lain tetap tersimpan.
  let pending = rows;
  let detail = "";
  let stored = false;
  for (let attempt = 0; attempt <= OPTIONAL_COLUMNS.length && !stored; attempt += 1) {
    const res = await insert(pending);
    if (res.ok) {
      stored = true;
      break;
    }
    detail = await res.text();
    const unknown = OPTIONAL_COLUMNS.find((col) => col in pending[0] && detail.includes(`'${col}' column`));
    if (!unknown) break;
    pending = pending.map(({ [unknown]: _omit, ...row }) => row);
  }
  if (!stored) {
    await removeUploaded();
    console.error("create-capsule insert", detail);
    return json(500, { error: "Capsule belum terkirim. Token tidak dipotong.", reason: "Database menolak menyimpan capsule. Coba lagi, atau hubungi admin CapsuleMe.", code: "CAPSULE-SIMPAN" });
  }

  // ── Token dipotong hanya setelah capsule tersimpan, lewat fungsi database use_sender_credit
  // (memotong 1 token dan mencatat riwayat ke sender_token_log). Satu panggilan per penerima.
  let last = null;
  const charged = [];
  for (const row of rows) {
    const contact = row.recipient_email || "";
    const result = await rpc("use_sender_credit", {
      p_code: accessCode,
      p_recipient_name: row.to_name,
      p_recipient_email: contact.includes("@") ? contact : null,
      p_recipient_wa: contact && !contact.includes("@") ? contact : null,
      p_capsule_id: row.id,
      p_theme: row.theme,
      p_open_at: row.open_at,
    });
    if (!result || !result.ok) {
      // Penerima yang belum terpotong tokennya dibatalkan, supaya tidak ada capsule gratis.
      const notCharged = ids.filter((id) => !charged.includes(id));
      await deleteCapsules(notCharged);
      if (!charged.length) await removeUploaded();
      return json(result && result.httpError ? 500 : 402, {
        error: (result && result.error) || "Gagal mencatat pemakaian token. Capsule dibatalkan, silakan kirim ulang.",
        detail: result && result.detail,
        saved: charged.length,
      });
    }
    charged.push(row.id);
    last = result;
  }

  return json(200, {
    ok: true,
    credits: last.sisa,
    sisa: last.sisa,
    total: last.total,
    used: last.used,
    capsules: rows.map((row) => ({ id: row.id, slug: row.id, recipient_url: `${siteUrl}/untuk/${row.id}`, images: images.length })),
  });
};
