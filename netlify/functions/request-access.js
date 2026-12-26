const { json, parseBody, configured, supabase } = require("../lib/shared");

// Pengajuan akses. Status dan token ditentukan di sini, bukan dari isian pengunjung.
exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });
  if (!configured()) return json(501, { error: "Backend belum dikonfigurasi" });

  const payload = parseBody(event);
  if (!payload) return json(400, { error: "Body JSON tidak valid" });
  const text = (value, max) => String(value || "").trim().slice(0, max);

  const name = text(payload.nama, 120);
  const email = text(payload.email, 200).toLowerCase();
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { error: "Nama dan email yang benar wajib diisi." });

  try {
    const waiting = await supabase(`senders?email=eq.${encodeURIComponent(email)}&status=eq.pending&select=id&limit=1`);
    if (waiting.length === 0) {
      await supabase("senders", {
        method: "POST",
        body: JSON.stringify({
          name,
          email,
          whatsapp: text(payload.whatsapp, 40),
          company: text(payload.company, 160) || text(payload.tujuan, 40),
          catatan: (payload.asal === "surat" ? "[Dari penerima surat] " : "") + text(payload.catatan, 1000),
          status: "pending",
          credits: 0,
        }),
      });
    }
    return json(200, { ok: true });
  } catch (error) {
    console.error("request-access", error.message);
    return json(500, { error: "Gagal mengirim pengajuan. Coba lagi." });
  }
};
