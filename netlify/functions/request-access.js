const { json, parseBody, configured, supabase } = require("../lib/shared");

// Nomor disamakan ke bentuk 62..., supaya 0812-3456 dan +62 812 3456 dianggap nomor yang sama.
function phoneKey(value) {
  let digits = String(value || "").replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "62" + digits.slice(1);
  else if (digits.startsWith("8")) digits = "62" + digits;
  if (digits.startsWith("620")) digits = "62" + digits.slice(3);
  return digits.length >= 10 && digits.length <= 15 ? digits : "";
}

// Satu email dan satu nomor hanya untuk satu akun (jatah token gratis sekali). Yang pernah ditolak boleh mengajukan lagi.
async function findExisting(email, phone) {
  const national = phone.startsWith("62") ? phone.slice(2) : phone;
  // Data lama bisa memakai spasi atau tanda hubung, jadi dicari per angka lalu dipastikan lagi di bawah.
  const [byPhone, byEmail] = await Promise.all([
    supabase(`senders?whatsapp=ilike.${encodeURIComponent("*" + national.split("").join("*") + "*")}&select=status,email,whatsapp&limit=200`),
    supabase(`senders?email=ilike.${encodeURIComponent(email)}&select=status,email,whatsapp&limit=200`),
  ]);
  const same = [
    ...byPhone.filter((s) => phoneKey(s.whatsapp) === phone),
    ...byEmail.filter((s) => String(s.email || "").trim().toLowerCase() === email),
  ].filter((s) => s.status !== "rejected");
  return same.find((s) => s.status !== "pending") || same[0];
}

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
  const phone = phoneKey(payload.whatsapp);
  if (!phone) return json(400, { error: "Isi nomor WhatsApp yang benar, contoh 0812 3456 7890." });

  try {
    const existing = await findExisting(email, phone);
    if (existing) {
      return json(409, {
        error: existing.status === "pending"
          ? "Email atau nomor WhatsApp ini sudah diajukan dan masih ditinjau. Tunggu kode aksesnya ya."
          : "Email atau nomor WhatsApp ini sudah punya akun. Masuk dengan kode aksesmu, atau hubungi admin kalau lupa kodenya.",
      });
    }
    await supabase("senders", {
      method: "POST",
      body: JSON.stringify({
        name,
        email,
        whatsapp: phone,
        company: text(payload.company, 160) || text(payload.tujuan, 40),
        catatan: (payload.asal === "surat" ? "[Dari penerima surat] " : "") + text(payload.catatan, 1000),
        status: "pending",
        credits: 0,
      }),
    });
    return json(200, { ok: true });
  } catch (error) {
    console.error("request-access", error.message);
    return json(500, { error: "Gagal mengirim pengajuan. Coba lagi." });
  }
};
