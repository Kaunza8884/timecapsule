const { json, wait, parseBody, configured, supabase, rpc } = require("../lib/shared");

// Logo/foto pengirim disimpan di akun, supaya sama di semua perangkat.
// Tanpa "avatar": membaca. Dengan "avatar": menyimpan ("" berarti dihapus; null di database berarti belum pernah dipasang).
const VALID_AVATAR = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;
const MAX_AVATAR = 150000;

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });
  if (!configured()) return json(501, { error: "Backend belum dikonfigurasi" });

  const payload = parseBody(event);
  const code = String((payload && payload.accessCode) || "").trim().toUpperCase();
  if (!code || code.length > 40) return json(400, { error: "Kode akses tidak valid" });

  const saving = Object.prototype.hasOwnProperty.call(payload, "avatar");
  const avatar = payload.avatar;
  if (saving && avatar !== "" && !(typeof avatar === "string" && avatar.length <= MAX_AVATAR && VALID_AVATAR.test(avatar))) {
    return json(400, { error: "Gambar tidak bisa dipakai. Coba gambar lain." });
  }

  try {
    const sender = await rpc("check_sender_code", { p_code: code });
    if (!sender || !sender.ok) {
      await wait(600);
      return json(401, { error: "Sesi pengirim tidak berlaku. Keluar lalu masuk lagi." });
    }
    const path = `senders?id=eq.${encodeURIComponent(sender.id)}&select=avatar`;
    const rows = saving
      ? await supabase(path, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ avatar }) })
      : await supabase(path);
    if (!rows || !rows[0]) return json(404, { error: "Akun pengirim tidak ditemukan" });
    return json(200, { ok: true, avatar: rows[0].avatar ?? null });
  } catch (error) {
    console.error("sender-profile", error.message);
    return json(500, { error: "Logo belum bisa disimpan ke akun. Coba lagi nanti." });
  }
};
