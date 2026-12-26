const crypto = require("crypto");
const { json, wait, parseBody, digest, createSession } = require("../lib/shared");

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });

  // Sandi owner hanya disimpan di pengaturan Netlify, tidak di kode aplikasi.
  if (!process.env.ADMIN_PASSWORD) return json(501, { error: "Sandi admin belum diatur di server" });

  const payload = parseBody(event);
  if (!payload) return json(400, { error: "Body JSON tidak valid" });

  const ok = crypto.timingSafeEqual(digest(payload.password || ""), digest(process.env.ADMIN_PASSWORD));
  if (!ok) {
    // Jeda singkat supaya sandi tidak mudah ditebak berulang-ulang.
    await wait(600);
    return json(401, { error: "Password salah" });
  }

  return json(200, { ok: true, token: createSession() });
};
