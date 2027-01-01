const { missingEnv, serviceHeaders } = require("../lib/shared");

const json = (statusCode, body) => ({
  statusCode,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const required = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "RESEND_API_KEY", "EMAIL_FROM", "SITE_URL"];

async function supabaseFetch(path, options = {}) {
  const base = process.env.SUPABASE_URL.replace(/\/$/, "");
  const headers = {
    ...serviceHeaders(),
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  return fetch(`${base}/rest/v1/${path}`, { ...options, headers });
}

// Nama dan perusahaan berasal dari isian pengguna: di-escape supaya tidak bisa menyisipkan HTML ke email.
const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

async function sendEmail(capsule) {
  const sender = capsule.senders || {};
  const toName = esc(capsule.to_name);
  const fromName = esc(capsule.from_name || sender.name || "Pengirim");
  const company = esc(capsule.company ?? sender.company ?? "");
  const link = `${process.env.SITE_URL.replace(/\/$/, "")}/untuk/${capsule.id}`;
  const subject = `CapsuleMe untuk ${capsule.to_name} sudah siap dibuka`;
  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#1f2937">
      <h2>Halo ${toName},</h2>
      <p><strong>${fromName}</strong>${company ? ` dari <strong>${company}</strong>` : ""} mengirimkan CapsuleMe untukmu.</p>
      <p>Capsule sudah siap dibuka.</p>
      <p><a href="${link}" style="display:inline-block;background:#111827;color:white;padding:12px 18px;border-radius:8px;text-decoration:none">Buka CapsuleMe</a></p>
      <p style="font-size:12px;color:#6b7280">Tidak ada data yang diminta. Abaikan email ini jika kamu merasa tidak mengenal pengirim.</p>
    </div>
  `;

  return fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: capsule.recipient_email,
      subject,
      html,
    }),
  });
}

exports.handler = async (event) => {
  const missing = missingEnv(required); // termasuk kunci yang ada isinya tetapi bukan kunci server
  if (missing.length) return json(501, { error: "Backend email belum dikonfigurasi", missing });

  const secret = process.env.SEND_EMAILS_SECRET;
  if (secret && event.queryStringParameters?.secret !== secret) {
    return json(401, { error: "Secret salah" });
  }

  // Capsule yang sudah waktunya, belum dikirimi email, dan kontaknya berupa alamat email.
  // (Kontak berupa nomor WA atau kosong tidak diambil, jadi tidak diperiksa ulang setiap kali.)
  const now = encodeURIComponent(new Date().toISOString());
  const duePath = `capsules?or=(is_sent.is.null,is_sent.eq.false)&open_at=lte.${now}&recipient_email=like.*%40*&select=*,senders(name,company)`;
  const dueRes = await supabaseFetch(duePath);
  if (!dueRes.ok) return json(500, { error: "Gagal mengambil capsule due", detail: await dueRes.text() });

  const dueCapsules = await dueRes.json();
  const results = [];

  for (const capsule of dueCapsules) {
    if (!capsule.recipient_email || !String(capsule.recipient_email).includes("@")) continue;
    const emailRes = await sendEmail(capsule);
    if (emailRes.ok) {
      await supabaseFetch(`capsules?id=eq.${capsule.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_sent: true }),
      });
      results.push({ id: capsule.id, ok: true });
    } else {
      results.push({ id: capsule.id, ok: false, detail: await emailRes.text() });
    }
  }

  return json(200, { ok: true, sent: results.filter((r) => r.ok).length, results });
};
