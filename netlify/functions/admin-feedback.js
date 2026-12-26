const { json, configured, supabase, verifySession } = require("../lib/shared");

// Panel owner: daftar penilaian dan harapan. Rata-rata pengirim memakai penilaian terakhir tiap akun.
exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });
  if (!verifySession(event)) return json(401, { error: "Sesi berakhir. Silakan masuk lagi." });
  if (!configured()) return json(501, { error: "Backend belum dikonfigurasi" });

  try {
    const rows = await supabase("feedback?select=id,dedupe_key,role,rating,wish,allow_public,display_name,sender_id,created_at,senders(name,company)&order=created_at.desc&limit=1000");
    const summarize = (role) => {
      const seen = new Set();
      const ratings = rows
        .filter((r) => r.role === role)
        .filter((r) => {
          const who = role === "pengirim" ? r.sender_id || r.dedupe_key : r.dedupe_key;
          return seen.has(who) ? false : seen.add(who);
        })
        .map((r) => r.rating);
      return { count: ratings.length, average: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null };
    };
    return json(200, {
      ok: true,
      summary: { penerima: summarize("penerima"), pengirim: summarize("pengirim") },
      items: rows.map((r) => ({
        id: r.id,
        role: r.role,
        rating: r.rating,
        wish: r.wish,
        allowPublic: r.allow_public,
        // Nama penerima hanya terlihat kalau diizinkan; pengirim memang dikenal owner.
        name: r.role === "pengirim" ? r.senders?.name || r.display_name : r.display_name,
        createdAt: r.created_at,
      })),
    });
  } catch (error) {
    console.error("admin-feedback", error.message);
    return json(500, { error: "Penilaian belum bisa dimuat. Coba lagi." });
  }
};
