const { json, parseBody, configured, supabase, rpc, verifySession } = require("../lib/shared");

// Panel owner: daftar pengirim, setujui/tolak pengajuan, tambah token, aktif/nonaktif.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COLUMNS = "id,name,company,email,whatsapp,catatan,status,access_code,credits,credits_used,is_active,created_at,approved_at,last_used_at";
const MAX_TOKENS = 1000;

const getSender = async (id) => (await supabase(`senders?id=eq.${id}&select=${COLUMNS}`))[0];
const patchSender = async (filter, body) =>
  (await supabase(`senders?${filter}&select=${COLUMNS}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(body) }))[0];

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });
  if (!verifySession(event)) return json(401, { error: "Sesi berakhir. Silakan masuk lagi." });
  if (!configured()) return json(501, { error: "Backend belum dikonfigurasi" });

  const payload = parseBody(event);
  if (!payload) return json(400, { error: "Body JSON tidak valid" });
  const { action, id } = payload;

  try {
    if (action === "list") {
      return json(200, { ok: true, senders: await supabase(`senders?select=${COLUMNS}&order=created_at.desc&limit=500`) });
    }

    if (!UUID.test(String(id || ""))) return json(400, { error: "Pengirim tidak valid" });
    const tokens = Number(payload.tokens);
    if ((action === "approve" || action === "add_tokens") && !(Number.isInteger(tokens) && tokens >= 1 && tokens <= MAX_TOKENS)) {
      return json(400, { error: `Jumlah token harus 1 sampai ${MAX_TOKENS}` });
    }

    const sender = await getSender(id);
    if (!sender) return json(404, { error: "Pengirim tidak ditemukan" });

    if (action === "approve") {
      // Mencegah persetujuan ganda yang menimpa kode atau token pengirim aktif.
      if (sender.status === "approved") return json(409, { error: "Pengirim ini sudah disetujui" });
      const result = await rpc("approve_sender", { p_sender_id: id, p_credits: tokens });
      if (!result || !result.ok) return json(409, { error: (result && result.error) || "Gagal menyetujui pengirim" });
      return json(200, { ok: true, sender: await getSender(id) });
    }
    if (action === "reject") {
      const updated = await patchSender(`id=eq.${id}&status=eq.pending`, { status: "rejected" });
      return updated ? json(200, { ok: true, sender: updated }) : json(409, { error: "Pengajuan ini sudah diproses" });
    }
    if (sender.status !== "approved") return json(409, { error: "Pengirim belum disetujui" });
    if (action === "add_tokens") {
      const result = await rpc("add_sender_credits", { p_sender_id: id, p_jumlah: tokens });
      if (!result || !result.ok) return json(409, { error: (result && result.error) || "Gagal menambah token" });
      return json(200, { ok: true, sender: await getSender(id) });
    }
    if (action === "set_active" && typeof payload.active === "boolean") {
      return json(200, { ok: true, sender: await patchSender(`id=eq.${id}`, { is_active: payload.active }) });
    }
    return json(400, { error: "Tindakan tidak dikenal" });
  } catch (error) {
    console.error("admin-senders", action, error.message);
    return json(500, { error: "Gagal memproses permintaan ke database" });
  }
};
