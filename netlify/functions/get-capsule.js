const { configured, serviceHeaders, storageHeaders } = require("../lib/shared");

const json = (statusCode, body) => ({
  statusCode,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

// Lampiran gambar ada di Supabase Storage (bucket privat), folder <id capsule>/.
const BUCKET = "capsule-images";
const SIGNED_URL_SECONDS = 60 * 60 * 6;
// Link penerima resmi: /untuk/<id capsule> (uuid).
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Jangan menunggu isi respons gagal atau mencatat teks dari luar.
function failedStorage(operation, response) {
  console.error(operation, response.status);
  response.body?.cancel().catch(() => {});
  return [];
}

// Capsule lama atau capsule tanpa lampiran mengembalikan daftar kosong, tidak pernah galat.
async function listImages(base, capsuleId) {
  try {
    const listRes = await fetch(`${base}/storage/v1/object/list/${BUCKET}`, {
      method: "POST",
      headers: { ...storageHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ prefix: `${capsuleId}/`, limit: 20, sortBy: { column: "name", order: "asc" } }),
    });
    if (!listRes.ok) return failedStorage("get-capsule daftar foto", listRes);
    const files = await listRes.json();
    if (!Array.isArray(files)) console.error("get-capsule daftar foto", "INVALID_RESPONSE");
    return (Array.isArray(files) ? files : [])
      .filter((file) => file && file.name && /\.(jpg|png|webp)$/.test(file.name))
      .map((file) => `${capsuleId}/${file.name}`);
  } catch (error) {
    // Surat tetap terbuka tanpa foto; sebabnya hanya terlihat di log ini.
    console.error("get-capsule daftar foto", error instanceof SyntaxError ? "INVALID_RESPONSE" : "NETWORK_ERROR");
    return [];
  }
}

async function signImages(base, paths) {
  if (!paths.length) return [];
  try {

    const signRes = await fetch(`${base}/storage/v1/object/sign/${BUCKET}`, {
      method: "POST",
      headers: { ...storageHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ expiresIn: SIGNED_URL_SECONDS, paths }),
    });
    if (!signRes.ok) return failedStorage("get-capsule tautan foto", signRes);
    const signed = await signRes.json();
    const urls = (Array.isArray(signed) ? signed : [])
      .map((item) => item && (item.signedURL || item.signedUrl))
      .filter((path) => path && typeof path === "string")
      .map((path) => `${base}/storage/v1${path.startsWith("/") ? "" : "/"}${path}`);
    // Storage menjawab per foto, jadi 200 belum tentu lengkap. Yang dicatat hanya jumlah berhasil/diminta, bukan nama berkas atau galatnya.
    if (urls.length !== paths.length) console.error("get-capsule tautan foto", Array.isArray(signed) ? "PARTIAL" : "INVALID_RESPONSE", `${urls.length}/${paths.length}`);
    return urls;
  } catch (error) {
    console.error("get-capsule tautan foto", error instanceof SyntaxError ? "INVALID_RESPONSE" : "NETWORK_ERROR");
    return [];
  }
}

exports.handler = async (event) => {
  const id = String(event.queryStringParameters?.slug || event.queryStringParameters?.id || "").trim();
  if (!id) return json(400, { error: "Slug wajib diisi" });
  // Link lama/contoh (mis. "siti-2") bukan capsule server: jawab "tidak ditemukan" tanpa bertanya ke database.
  if (!UUID.test(id)) return json(404, { error: "Capsule tidak ditemukan" });

  if (!configured()) return json(501, { error: "Backend belum dikonfigurasi" });

  const base = process.env.SUPABASE_URL.replace(/\/$/, "");
  const headers = serviceHeaders();

  const res = await fetch(`${base}/rest/v1/capsules?id=eq.${encodeURIComponent(id)}&select=*,senders(name,company)`, { headers });
  if (!res.ok) return json(500, { error: "Gagal mengambil capsule", detail: await res.text() });

  const rows = await res.json();
  const row = rows[0];
  if (!row) return json(404, { error: "Capsule tidak ditemukan" });

  const sender = row.senders || {};
  // Sebelum waktunya, isi pesan dan foto tidak keluar dari server sama sekali.
  const now = Date.now();
  const locked = new Date(row.open_at).getTime() > now;
  const imagePaths = await listImages(base, row.id);
  const siteUrl = (process.env.SITE_URL || "").replace(/\/$/, "");
  // Kontak penerima (email/WA) sengaja tidak dikirim: siapa pun yang memegang link tidak perlu melihatnya.
  return json(200, {
    id: row.id,
    slug: row.id,
    from: row.from_name || sender.name || "Pengirim",
    company: row.company ?? sender.company ?? "",
    to: row.to_name,
    locked,
    now,
    message: locked ? undefined : row.message,
    teaser: row.teaser || "",
    // Petunjuk yang aman dibocorkan saat masih terkunci.
    peek: { photos: imagePaths.length, words: String(row.message || "").trim().split(/\s+/).filter(Boolean).length },
    createdAt: row.created_at,
    theme: row.theme,
    openAt: row.open_at,
    images: locked ? [] : await signImages(base, imagePaths),
    avatar: row.sender_avatar || "",
    envelope: row.envelope || "klasik",
    recipientType: row.recipient_type || "personal",
    recipientUrl: siteUrl ? `${siteUrl}/untuk/${row.id}` : undefined,
  });
};
