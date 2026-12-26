const { json, wait, parseBody, configured, supabase, rpc } = require("../lib/shared");

// Penilaian aplikasi. Penerima dibuktikan lewat surat yang sudah terbuka, pengirim lewat kode akses.
// Satu penilaian per surat, atau satu per hari untuk pengirim; kiriman ulang memperbarui yang lama.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const firstName = (value) => String(value || "").trim().split(/\s+/)[0].slice(0, 40);

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });
  if (!configured()) return json(501, { error: "Backend belum dikonfigurasi" });

  const payload = parseBody(event);
  if (!payload) return json(400, { error: "Permintaan tidak valid." });
  const { rating } = payload;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return json(400, { error: "Pilih 1 sampai 5 bintang dulu." });
  const allowPublic = payload.allowPublic === true;
  const row = {
    rating,
    wish: String(payload.wish || "").trim().slice(0, 600) || null,
    allow_public: allowPublic,
    created_at: new Date().toISOString(),
  };

  try {
    if (payload.slug !== undefined) {
      const slug = String(payload.slug).toLowerCase();
      if (!UUID.test(slug)) return json(404, { error: "Surat tidak ditemukan." });
      const capsule = (await supabase(`capsules?id=eq.${slug}&select=id,open_at,to_name,sender_id`))[0];
      if (!capsule) return json(404, { error: "Surat tidak ditemukan." });
      if (new Date(capsule.open_at).getTime() > Date.now()) return json(403, { error: "Suratnya belum terbuka." });
      Object.assign(row, { role: "penerima", dedupe_key: `r:${capsule.id}`, sender_id: capsule.sender_id, display_name: allowPublic ? firstName(capsule.to_name) : null });
    } else {
      const sender = await rpc("check_sender_code", { p_code: String(payload.accessCode || "").trim().toUpperCase().slice(0, 40) });
      if (!sender || !sender.ok) {
        await wait(600);
        return json(401, { error: "Sesi pengirim tidak berlaku. Keluar lalu masuk lagi." });
      }
      const day = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
      Object.assign(row, { role: "pengirim", dedupe_key: `s:${sender.id}:${day}`, sender_id: sender.id, display_name: allowPublic ? firstName(sender.name) : null });
    }
    await supabase("feedback?on_conflict=dedupe_key", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(row),
    });
    return json(200, { ok: true });
  } catch (error) {
    console.error("submit-feedback", error.message);
    return json(500, { error: "Penilaian belum terkirim. Coba lagi sebentar lagi." });
  }
};
