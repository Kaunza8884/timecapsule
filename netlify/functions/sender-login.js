const { json, wait, parseBody, configured, rpc } = require("../lib/shared");

// Login pengirim lewat server, supaya tabel senders tidak perlu bisa dibaca publik.
exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });
  if (!configured()) return json(501, { error: "Backend belum dikonfigurasi" });

  const payload = parseBody(event);
  const code = String((payload && payload.code) || "").trim().toUpperCase();
  if (!code || code.length > 40) return json(400, { error: "Kode akses tidak valid" });

  try {
    const result = await rpc("check_sender_code", { p_code: code });
    if (!result || !result.ok) {
      // Jeda singkat supaya kode tidak mudah ditebak berulang-ulang.
      await wait(600);
      return json(401, { error: (result && result.error) || "Kode akses tidak ditemukan" });
    }
    return json(200, result);
  } catch (error) {
    console.error("sender-login", error.message);
    return json(500, { error: "Gagal terhubung ke server. Coba lagi." });
  }
};
