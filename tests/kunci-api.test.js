// Tes rilis KUNCI-API-SAJA.patch: kunci server Supabase dalam dua format, lama (JWT service_role) dan baru (sb_secret_...).
// Hanya Node 20 (node:test), tanpa jaringan, tanpa .env, tanpa dependensi:   node --test tests/kunci-api.test.js
//
// Yang diperiksa adalah permintaan AKHIR yang sampai ke fetch, bukan teks kodenya: alamat, metode, isi, dan header sesudah dinormalkan
// dengan `new Request()`, seperti yang dilakukan fetch asli. Jadi header dari objek biasa, Headers, pasangan, atau Request diperlakukan
// sama, nama header tidak membedakan huruf besar, dan nama yang ditulis dua kali terlihat sebagai nilai gabungan "a, b".
//
// Tiruan Supabase di sini sengaja KETAT:
//   - setiap permintaan ke /rest/v1 dan /storage/v1 harus membawa apikey yang tepat;
//   - kunci lama harus ada di apikey DAN Authorization: Bearer, persis seperti yang dikirim versi tayang sebelum patch ini;
//   - kunci baru di REST: tidak boleh ada Authorization sama sekali (dokumentasi Supabase: kunci baru bukan JWT);
//   - kunci baru di Storage: Authorization WAJIB ada (kode sumber supabase/storage, src/http/schemas/auth.ts) dan nilainya harus
//     sama persis dengan apikey (pengumuman Supabase, GitHub discussion 29260).
// Yang TIDAK dibuktikan di sini: perilaku platform Supabase yang sesungguhnya. Itu diperiksa dengan kunci sungguhan sebelum kunci di
// Netlify diganti (RANCANGAN-KUNCI-API-SUPABASE.md, bagian 8b, 8d, dan 9).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const Module = require("module");

// Kunci tiruan. Kunci lama dirakit saat tes berjalan supaya berkas ini tidak memuat teks berbentuk JWT. Susunannya sama dengan kunci
// service_role Supabase (alg dan typ di bagian pertama; iss, ref, role, iat, exp di bagian kedua); tanda tangannya asal-asalan.
const b64 = (isi) => Buffer.from(typeof isi === "string" ? isi : JSON.stringify(isi)).toString("base64url");
const jwtTiruan = (payload, header = { alg: "HS256", typ: "JWT" }) => `${b64(header)}.${b64(payload)}.tanda-tangan-tiruan-0123456789-abcdefghij_KLMNOP`;
const isiJwt = (role) => ({ iss: "supabase", ref: "refproyektiruan00001", role, iat: 1700000000, exp: 2015360000 });
const LAMA = jwtTiruan(isiJwt("service_role"));
const BARU = "sb_secret_uji_kunci-baru_1234567890";
const PUBLIK = "sb_publishable_uji_kunci_browser";
const KUNCI = [["kunci lama", LAMA], ["kunci baru", BARU]];
const kunciBaru = (key) => key.startsWith("sb_secret_");
const SENDER = "11111111-1111-4111-8111-111111111111";
const CAPSULE = "22222222-2222-4222-8222-222222222222";

const ENV = {
  SUPABASE_URL: "http://mock/sb", SUPABASE_SERVICE_ROLE_KEY: LAMA, SITE_URL: "https://contoh.test", RESEND_API_KEY: "resend-uji",
  EMAIL_FROM: "surat@contoh.test", ADMIN_PASSWORD: "owner-uji", ANTHROPIC_API_KEY: "ai-uji",
};
Object.assign(process.env, ENV);
delete process.env.SEND_EMAILS_SECRET;
const pakaiKunci = (key) => { process.env.SUPABASE_SERVICE_ROLE_KEY = key; };
// Menjalankan fn dengan variabel yang diubah (undefined = dihapus), lalu mengembalikannya.
async function denganEnv(ubah, fn) {
  const lama = Object.fromEntries(Object.keys(ubah).map((k) => [k, process.env[k]]));
  const pasang = (isi) => { for (const [k, v] of Object.entries(isi)) if (v === undefined) delete process.env[k]; else process.env[k] = v; };
  pasang(ubah);
  try { return await fn(); } finally { pasang(lama); }
}

// ── Pustaka AI tiruan, supaya generate-message bisa diuji tanpa dependensi dan tanpa jaringan.
const aiCalls = [];
class AnthropicTiruan {
  constructor(options) {
    aiCalls.push({ buat: options });
    this.messages = { create: async (args) => { aiCalls.push({ pesan: args }); return { stop_reason: "end_turn", content: [{ type: "text", text: "Halo Ani, selamat ulang tahun." }] }; } };
  }
}
for (const nama of ["AuthenticationError", "PermissionDeniedError", "RateLimitError", "BadRequestError", "APIConnectionTimeoutError"]) AnthropicTiruan[nama] = class extends Error {};
const muatAsli = Module._load;
Module._load = function muat(request, ...lain) { return request === "@anthropic-ai/sdk" ? AnthropicTiruan : muatAsli.call(this, request, ...lain); };

// ── Tiruan Supabase dan Resend.
const reply = (status, body) => new Response(body === null ? null : JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const calls = [];
const resetCalls = () => { calls.splice(0); aiCalls.splice(0); };
const supabaseCalls = () => calls.filter((c) => c.host === "mock");
// Kegagalan yang disengaja: { unggah, token, daftar, tautan }, masing-masing fungsi (panggilan ke berapa, mulai 1) => jawaban, atau
// undefined untuk jawaban biasa.
let gangguan = {}, hitungan = {};
const ganggu = (nama) => gangguan[nama]?.((hitungan[nama] = (hitungan[nama] || 0) + 1));
const pasangGangguan = (isi) => { gangguan = isi; hitungan = {}; };

const capsuleRow = {
  id: CAPSULE, sender_id: SENDER, to_name: "Ani Uji", from_name: "Abi Uji", company: null, recipient_email: "ani@contoh.test", recipient_type: "friend",
  theme: "birthday", message: "Halo Ani, selamat ulang tahun.", open_at: "2020-01-01T00:00:00.000Z", is_sent: false, created_at: "2019-12-01T00:00:00.000Z",
  teaser: null, sender_avatar: null, envelope: "klasik", senders: { name: "Abi Uji", company: "PT Uji" },
};
let statusAkun = "approved";
const akun = () => ({
  id: SENDER, name: "Abi Uji", company: "PT Uji", email: "abi@contoh.test", whatsapp: "628111222333", catatan: "", status: statusAkun, access_code: "ABC123",
  credits: 10, credits_used: 5, is_active: true, created_at: "2026-01-01T00:00:00.000Z", approved_at: null, last_used_at: null, avatar: null,
});
const penilaian = { id: 1, dedupe_key: `s:${SENDER}:2026-12-31`, role: "pengirim", rating: 5, wish: null, allow_public: false, display_name: null, sender_id: SENDER, created_at: "2026-12-31T00:00:00.000Z", senders: { name: "Abi Uji", company: "PT Uji" } };

function restMock(url, method) {
  const tabel = url.pathname.replace("/sb/rest/v1/", ""), q = url.searchParams;
  if (method === "POST" && tabel === "rpc/check_sender_code") return reply(200, { ok: true, id: SENDER, name: "Abi Uji", sisa: 5, total: 10, used: 5 });
  if (method === "POST" && tabel === "rpc/use_sender_credit") return ganggu("token") || reply(200, { ok: true, sisa: 4, total: 10, used: 6 });
  if (method === "POST" && ["rpc/approve_sender", "rpc/add_sender_credits"].includes(tabel)) return reply(200, { ok: true });
  if (tabel === "capsules") return method === "GET" ? reply(200, [capsuleRow]) : method === "POST" ? reply(201, []) : reply(204, null);
  // Pencarian email atau nomor yang sudah terdaftar (request-access) dijawab kosong; selebihnya satu akun.
  if (tabel === "senders") return method === "POST" ? reply(201, null) : reply(200, method === "GET" && (q.has("whatsapp") || q.has("email")) ? [] : [akun()]);
  if (tabel === "feedback") return method === "GET" ? reply(200, [penilaian]) : reply(201, null);
  return reply(404, { message: `tidak ada tiruan untuk ${method} ${url.pathname}` });
}
function storageMock(url, method) {
  const p = url.pathname.replace("/sb/storage/v1/", "");
  if (method === "POST" && p === "bucket") return reply(200, { name: "capsule-images" });
  if (method === "POST" && p.startsWith("object/list/")) return ganggu("daftar") || reply(200, [{ name: "0.png" }]);
  if (method === "POST" && p.startsWith("object/sign/")) return ganggu("tautan") || reply(200, [{ signedURL: `/object/sign/capsule-images/${CAPSULE}/0.png?token=uji` }]);
  if (method === "POST" && p.startsWith("object/")) return ganggu("unggah") || reply(200, { Key: p.slice("object/".length) });
  if (method === "DELETE" && p.startsWith("object/")) return reply(200, []);
  return reply(404, { message: `tidak ada tiruan untuk ${method} ${url.pathname}` });
}

global.fetch = async (input, init) => {
  const req = new Request(input, init); // normalisasi yang sama dengan fetch asli
  const url = new URL(req.url), headers = Object.fromEntries(req.headers);
  const body = req.body ? Buffer.from(await req.arrayBuffer()) : null;
  calls.push({ host: url.host, path: url.pathname + url.search, method: req.method, headers, body });
  if (url.host === "api.resend.com") return headers.authorization === "Bearer resend-uji" ? reply(200, { id: "email-uji" }) : reply(401, { message: "kunci Resend salah" });
  if (url.host !== "mock") throw new Error("tes tidak boleh memakai jaringan: " + url.host);
  // Gerbang kunci yang ketat (lihat catatan di atas).
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim(), storage = url.pathname.startsWith("/sb/storage/v1/");
  if (!storage && !url.pathname.startsWith("/sb/rest/v1/")) return reply(404, { message: "alamat tidak dikenal" });
  if (!key || headers.apikey !== key) return reply(401, { message: "Invalid API key" });
  if (storage && headers.authorization === undefined) return reply(400, { statusCode: "400", error: "Error", message: "headers must have required property 'authorization'" });
  if (kunciBaru(key) && !storage ? headers.authorization !== undefined : headers.authorization !== `Bearer ${key}`) return reply(401, { message: "Invalid JWT" });
  return storage ? storageMock(url, req.method) : restMock(url, req.method);
};

const shared = require(path.join(__dirname, "../netlify/lib/shared.js"));
const fn = (name) => require(path.join(__dirname, "../netlify/functions", name + ".js")).handler;
const post = (name, body, headers = {}) => fn(name)({ httpMethod: "POST", headers, queryStringParameters: {}, body: JSON.stringify(body) });
const get = (name, query) => fn(name)({ httpMethod: "GET", headers: {}, queryStringParameters: query });
const parse = (res) => ({ status: res.statusCode, body: JSON.parse(res.body) });
const owner = () => ({ authorization: `Bearer ${shared.createSession()}` });
const png = "data:image/png;base64," + Buffer.from("isi-foto-uji").toString("base64");
const kirim = { accessCode: "ABC123", capsule: { message: "Halo Ani", openAt: "2027-06-01T00:00:00.000Z", theme: "birthday", images: [png] }, recipients: [{ name: "Ani Uji", email: "ani@contoh.test" }] };
const FOTO = `http://mock/sb/storage/v1/object/sign/capsule-images/${CAPSULE}/0.png?token=uji`;
const buka = () => get("get-capsule", { slug: CAPSULE });

// ── Pemeriksaan permintaan akhir.
const memuat = (c, key) => c.path.includes(key) || Boolean(c.body && c.body.includes(key));
function assertKeyHeaders(key) {
  assert.ok(supabaseCalls().length > 0, "harus ada permintaan ke Supabase");
  for (const c of calls) {
    const tujuan = `${c.method} ${c.host}${c.path}`;
    if (c.host !== "mock") { // layanan lain: kunci Supabase tidak boleh ikut dalam bentuk apa pun
      assert.ok(!memuat(c, key) && !Object.values(c.headers).some((nilai) => nilai.includes(key)), `kunci Supabase ikut terkirim ke ${tujuan}`);
      continue;
    }
    const storage = c.path.startsWith("/sb/storage/v1/");
    assert.ok(storage || c.path.startsWith("/sb/rest/v1/"), `alamat Supabase tidak dikenal: ${tujuan}`);
    assert.equal(c.headers.apikey, key, `apikey: ${tujuan}`);
    assert.equal(c.headers.authorization, kunciBaru(key) && !storage ? undefined : `Bearer ${key}`, `Authorization: ${tujuan}`);
    assert.ok(!memuat(c, key), `kunci hanya boleh ada di header: ${tujuan}`);
  }
}
const samar = (teks) => teks.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, (id) => ([SENDER, CAPSULE].includes(id) ? id : "<id>"));
const urutan = () => calls.map((c) => samar(`${c.method} ${c.host === "mock" ? c.path.split("?")[0].replace("/sb/", "") : c.host + c.path}`));
const dari = (awalan) => calls.filter((c) => `${c.method} ${c.path}`.startsWith(awalan));

// ── Semua fungsi yang memakai Supabase di versi tayang, masing-masing lewat jalur yang benar-benar sampai ke fetch.
const CEK = "POST rest/v1/rpc/check_sender_code", UNGGAH = "POST storage/v1/object/capsule-images/<id>/0.png";
const SKENARIO = [
  { nama: "masuk pengirim", fungsi: "sender-login", body: { code: "abc123" }, urutan: [CEK], periksa: (r) => assert.equal(r.body.id, SENDER) },
  { nama: "profil pengirim: baca logo", fungsi: "sender-profile", body: { accessCode: "ABC123" }, urutan: [CEK, "GET rest/v1/senders"] },
  {
    nama: "profil pengirim: simpan logo", fungsi: "sender-profile", body: { accessCode: "ABC123", avatar: png }, urutan: [CEK, "PATCH rest/v1/senders"],
    periksa: () => assert.equal(calls[1].headers.prefer, "return=representation", "header tambahan lewat options tetap terkirim"),
  },
  {
    nama: "kirim surat berfoto", fungsi: "create-capsule", body: kirim, urutan: [CEK, UNGGAH, "POST rest/v1/capsules", "POST rest/v1/rpc/use_sender_credit"],
    periksa: (r) => {
      assert.equal(r.body.ok, true);
      assert.equal(r.body.capsules.length, 1);
      assert.equal(r.body.capsules[0].images, 1);
      assert.equal(r.body.sisa, 4);
      assert.equal(calls[1].headers["x-upsert"], "true");
      assert.equal(calls[1].headers["content-type"], "image/png");
      assert.equal(calls[1].body.toString(), "isi-foto-uji");
      assert.equal(calls[2].headers.prefer, "return=representation");
    },
  },
  {
    nama: "buka surat berfoto", fungsi: "get-capsule", query: { slug: CAPSULE }, urutan: ["GET rest/v1/capsules", "POST storage/v1/object/list/capsule-images", "POST storage/v1/object/sign/capsule-images"],
    periksa: (r) => {
      assert.equal(r.body.locked, false);
      assert.equal(r.body.message, capsuleRow.message);
      assert.equal(r.body.peek.photos, 1);
      assert.deepEqual(r.body.images, [FOTO]);
    },
  },
  {
    nama: "email surat jatuh tempo", fungsi: "send-due-emails", body: {}, urutan: ["GET rest/v1/capsules", "POST api.resend.com/emails", "PATCH rest/v1/capsules"],
    periksa: (r) => {
      assert.equal(r.body.sent, 1);
      assert.deepEqual(r.body.results, [{ id: CAPSULE, ok: true }]);
      assert.equal(calls[1].headers.authorization, "Bearer resend-uji", "Resend memakai kuncinya sendiri");
    },
  },
  { nama: "penilaian dari pengirim", fungsi: "submit-feedback", body: { accessCode: "ABC123", rating: 5 }, urutan: [CEK, "POST rest/v1/feedback"] },
  {
    nama: "penilaian dari penerima", fungsi: "submit-feedback", body: { slug: CAPSULE, rating: 4, wish: "bagus" }, urutan: ["GET rest/v1/capsules", "POST rest/v1/feedback"],
    periksa: () => assert.equal(calls[1].headers.prefer, "resolution=merge-duplicates,return=minimal"),
  },
  {
    nama: "pengajuan akses", fungsi: "request-access", body: { nama: "Ani Uji", email: "ani@contoh.test", whatsapp: "0812 3456 7890" },
    urutan: ["GET rest/v1/senders", "GET rest/v1/senders", "POST rest/v1/senders"], periksa: (r) => assert.deepEqual(r.body, { ok: true }),
  },
  { nama: "owner: daftar pengirim", fungsi: "admin-senders", body: { action: "list" }, owner: true, urutan: ["GET rest/v1/senders"], periksa: (r) => assert.equal(r.body.senders.length, 1) },
  { nama: "owner: setujui pengajuan", akun: "pending", fungsi: "admin-senders", body: { action: "approve", id: SENDER, tokens: 10 }, owner: true, urutan: ["GET rest/v1/senders", "POST rest/v1/rpc/approve_sender", "GET rest/v1/senders"] },
  { nama: "owner: tolak pengajuan", akun: "pending", fungsi: "admin-senders", body: { action: "reject", id: SENDER }, owner: true, urutan: ["GET rest/v1/senders", "PATCH rest/v1/senders"] },
  { nama: "owner: tambah token", fungsi: "admin-senders", body: { action: "add_tokens", id: SENDER, tokens: 5 }, owner: true, urutan: ["GET rest/v1/senders", "POST rest/v1/rpc/add_sender_credits", "GET rest/v1/senders"] },
  {
    nama: "owner: nonaktifkan pengirim", fungsi: "admin-senders", body: { action: "set_active", id: SENDER, active: false }, owner: true, urutan: ["GET rest/v1/senders", "PATCH rest/v1/senders"],
    periksa: () => assert.equal(calls[1].headers.prefer, "return=representation"),
  },
  { nama: "owner: daftar penilaian", fungsi: "admin-feedback", body: {}, owner: true, urutan: ["GET rest/v1/feedback"], periksa: (r) => assert.equal(r.body.items.length, 1) },
  {
    nama: "bantuan menulis pesan (AI)", fungsi: "generate-message", body: { accessCode: "ABC123", to: "Ani", theme: "ulang tahun", relation: "teman", from: "Abi" }, urutan: [CEK],
    periksa: (r, key) => {
      assert.equal(r.body.text, "Halo Ani, selamat ulang tahun.");
      assert.equal(aiCalls.length, 2, "pustaka AI dibuat sekali dan dipanggil sekali");
      assert.ok(!JSON.stringify(aiCalls).includes(key), "kunci Supabase tidak boleh sampai ke layanan AI");
    },
  },
];
const jalankan = (s) => (s.query ? get(s.fungsi, s.query) : post(s.fungsi, s.body, s.owner ? owner() : {}));

for (const [jenis, key] of KUNCI) {
  for (const s of SKENARIO) {
    test(`${jenis} / ${s.nama}: setiap permintaan sampai ke tujuan dengan header kunci yang benar`, async () => {
      pakaiKunci(key); statusAkun = s.akun || "approved"; resetCalls();
      try {
        const r = parse(await jalankan(s));
        assert.equal(r.status, 200, JSON.stringify(r.body));
        assert.deepEqual(urutan(), s.urutan);
        assertKeyHeaders(key);
        s.periksa?.(r, key);
      } finally { statusAkun = "approved"; }
    });
  }

  // Jalur gagal di create-capsule memanggil tiga endpoint lain dengan kunci yang sama: buat bucket, hapus foto, hapus surat.
  test(`${jenis} / kirim surat: buat bucket lalu ulangi unggahan, hapus foto, dan hapus surat memakai header yang benar`, async (t) => {
    t.mock.method(console, "error", () => {}); // catatan galat create-capsule memang diharapkan di sini
    pakaiKunci(key);
    const jalan = async (kegagalan, images) => {
      pasangGangguan(kegagalan); resetCalls();
      try { return parse(await post("create-capsule", { ...kirim, capsule: { ...kirim.capsule, images } })); } finally { pasangGangguan({}); }
    };
    const HAPUS_FOTO = "DELETE storage/v1/object/capsule-images", HAPUS_SURAT = "DELETE rest/v1/capsules";

    // Bucket belum ada: dibuat sekali, lalu unggahan diulang.
    let r = await jalan({ unggah: (n) => (n === 1 ? reply(400, { statusCode: "404", error: "Bucket not found", message: "Bucket not found" }) : undefined) }, [png]);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.deepEqual(urutan(), [CEK, UNGGAH, "POST storage/v1/bucket", UNGGAH, "POST rest/v1/capsules", "POST rest/v1/rpc/use_sender_credit"]);
    for (const c of dari("POST /sb/storage/v1/")) assert.equal(c.headers["x-upsert"], "true", c.path);
    assert.equal(JSON.parse(calls[2].body).public, false, "bucket dibuat privat");
    assertKeyHeaders(key);

    // Foto kedua gagal: foto pertama dihapus, surat tidak disimpan, token tidak dipotong.
    r = await jalan({ unggah: (n) => (n === 2 ? reply(500, { message: "gangguan" }) : undefined) }, [png, png]);
    assert.equal(r.status, 502, JSON.stringify(r.body));
    assert.equal(r.body.code, "FOTO-500");
    assert.deepEqual(urutan(), [CEK, UNGGAH, UNGGAH.replace("0.png", "1.png"), HAPUS_FOTO]);
    assert.equal(JSON.parse(calls[3].body).prefixes.length, 1, "hanya foto pertama yang dihapus");
    assertKeyHeaders(key);

    // Token gagal dipotong: surat dan fotonya dihapus.
    r = await jalan({ token: () => reply(200, { ok: false, error: "Token habis" }) }, [png]);
    assert.equal(r.status, 402, JSON.stringify(r.body));
    assert.deepEqual(urutan(), [CEK, UNGGAH, "POST rest/v1/capsules", "POST rest/v1/rpc/use_sender_credit", HAPUS_SURAT, HAPUS_FOTO]);
    assertKeyHeaders(key);
  });
}

// Penjaga untuk patch berikutnya: fungsi baru tidak boleh luput dari pemeriksaan header di atas.
test("setiap fungsi server punya skenario header; admin-login memang tidak menghubungi Supabase", async () => {
  const TANPA_SUPABASE = ["admin-login"];
  const fungsi = fs.readdirSync(path.join(__dirname, "../netlify/functions")).filter((f) => /\.[cm]?[jt]sx?$/.test(f)).map((f) => f.replace(/\.[^.]+$/, ""));
  assert.deepEqual(fungsi.filter((f) => !TANPA_SUPABASE.includes(f) && !SKENARIO.some((s) => s.fungsi === f)), [],
    "fungsi baru: tambahkan skenarionya ke SKENARIO supaya header kuncinya terbukti. Kalau fungsi itu tidak memakai Supabase, tambahkan ke TANPA_SUPABASE dan buktikan di sini");
  for (const [, key] of [...KUNCI, ["kunci browser", PUBLIK], ["kosong", ""]]) {
    pakaiKunci(key); resetCalls();
    const r = parse(await post("admin-login", { password: "owner-uji" }));
    assert.equal(r.status, 200);
    assert.equal(shared.verifySession({ headers: { authorization: `Bearer ${r.body.token}` } }), true);
    assert.equal(calls.length, 0, "admin-login tidak boleh menghubungi layanan lain");
  }
});

// ── Bentuk header dan isi kunci.
const duaHeader = (key) => ({ apikey: key, Authorization: `Bearer ${key}` });

test("bentuk header: kunci lama selalu di dua header; kunci baru di REST hanya apikey, di Storage di dua header", () => {
  pakaiKunci(LAMA);
  assert.deepEqual(shared.serviceHeaders(), duaHeader(LAMA));
  assert.deepEqual(shared.storageHeaders(), duaHeader(LAMA));
  for (const h of [shared.serviceHeaders(), shared.storageHeaders()]) assert.deepEqual(Object.keys(h), ["apikey", "Authorization"], "urutannya seperti versi tayang");
  assert.equal(shared.configured(), true);
  pakaiKunci(BARU);
  assert.deepEqual(shared.serviceHeaders(), { apikey: BARU });
  assert.deepEqual(shared.storageHeaders(), duaHeader(BARU));
  assert.equal(shared.configured(), true);
});

test("spasi atau baris baru di ujung kunci dibuang: jenis kuncinya tetap dikenali, dan kedua header Storage tetap sama persis", async () => {
  for (const [isi, kunci] of [[` ${BARU}`, BARU], [`${BARU}\n`, BARU], [`\t${BARU} \r\n`, BARU], [` ${LAMA}`, LAMA], [`${LAMA}\n`, LAMA], [`\ufeff${LAMA}\u00a0`, LAMA]]) {
    pakaiKunci(isi); resetCalls();
    const r = parse(await buka()); // satu permintaan REST dan dua permintaan Storage
    assert.equal(r.status, 200, JSON.stringify(isi));
    assert.deepEqual(r.body.images, [FOTO], JSON.stringify(isi));
    assertKeyHeaders(kunci);
  }
});

// L-02. Yang diterima hanya dua bentuk kunci server. Pemeriksaannya membaca bentuk saja: keaslian dan masa berlaku tetap urusan Supabase.
test("isi kunci yang diterima: sb_secret_ dengan isi, dan JWT yang menyebut role service_role", () => {
  const diterima = {
    "kunci baru": BARU, "kunci baru terpendek": "sb_secret_a", "kunci baru dengan tanda hubung dan garis bawah": "sb_secret_Ab-1_2-cD",
    "JWT service_role": LAMA, "JWT service_role dengan algoritme lain": jwtTiruan(isiJwt("service_role"), { alg: "ES256", typ: "JWT", kid: "kunci-tiruan" }),
    "JWT service_role yang sudah lewat masa berlakunya (tidak diperiksa di sini)": jwtTiruan({ ...isiJwt("service_role"), exp: 1 }),
    "JWT service_role tanpa keterangan lain": jwtTiruan({ role: "service_role" }),
  };
  for (const [nama, isi] of Object.entries(diterima)) {
    pakaiKunci(isi);
    assert.equal(shared.configured(), true, nama);
    assert.equal(shared.serviceHeaders().apikey, isi, nama);
    assert.deepEqual(shared.missingEnv(["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"]), [], nama);
  }
});

const SALAH = {
  "kunci browser": PUBLIK, "kunci browser dengan spasi": ` ${PUBLIK}\n`, "hanya spasi": " \n",
  "sb_secret_ tanpa isi": "sb_secret_", "sb_secret_ tanpa isi, dengan spasi": " sb_secret_ \n", "sb_secret_ dengan titik": "sb_secret_POTONGAN1.POTONGAN2",
  "awalan sb_ lain": "sb_temp_POTONGAN1", "awalan huruf besar": "SB_SECRET_POTONGAN1",
  "teks sembarang": "POTONGAN1", "kata undefined": "undefined", "alamat proyek salah tempel": "https://POTONGAN1.supabase.co",
  "JWT anon": jwtTiruan(isiJwt("anon")), "JWT authenticated": jwtTiruan(isiJwt("authenticated")), "JWT tanpa role": jwtTiruan({ iss: "supabase", ref: "POTONGAN1" }),
  "JWT role bukan teks": jwtTiruan({ role: ["service_role"] }), "JWT isi bukan JSON": `${b64({ alg: "HS256" })}.${b64("POTONGAN1 bukan json")}.tanda`,
  "JWT bagian pertama bukan JSON": `POTONGAN1.${b64(isiJwt("service_role"))}.tanda`, "JWT tanpa alg": jwtTiruan(isiJwt("service_role"), { typ: "JWT" }),
  "JWT dua bagian": LAMA.split(".").slice(0, 2).join("."), "JWT empat bagian": `${LAMA}.POTONGAN1`, "JWT tanpa tanda tangan": LAMA.split(".").slice(0, 2).join(".") + ".",
  "JWT service_role terpotong di tengah isi": LAMA.slice(0, LAMA.indexOf(".") + 20), "isi JWT saja, tanpa tiga bagian": b64(isiJwt("service_role")),
  "baris baru di tengah kunci baru": "sb_secret_POTONGAN1\nPOTONGAN2", "baris baru di tengah kunci lama": LAMA.replace(".", ".\r\n"),
  "spasi di tengah": "sb_secret_POTONGAN1 POTONGAN2", "tersamar titik bulat": "sb_secret_POTONGAN1\u2022\u2022\u2022\u2022",
  "tanda kutip ikut": '"sb_secret_POTONGAN1"', "awalan Bearer ikut": "Bearer sb_secret_POTONGAN1", "dua kunci sekaligus": `${BARU},${BARU}`,
};
const RAHASIA = /POTONGAN|sb_publishable|sb_secret_|sb_temp_|supabase\.co/;

test("isi variabel bukan kunci server: semua fungsi 501 tanpa menghubungi Supabase, dan isinya tidak ikut ke jawaban atau log", async (t) => {
  const log = [];
  for (const tingkat of ["error", "warn", "log", "info", "debug"]) t.mock.method(console, tingkat, (...isi) => log.push(isi.map(String).join(" ")));
  for (const [nama, isi] of Object.entries(SALAH)) {
    pakaiKunci(isi); resetCalls();
    assert.equal(shared.configured(), false, nama);
    for (const s of SKENARIO) {
      const res = await jalankan(s), r = parse(res);
      assert.equal(r.status, 501, `${nama}, ${s.nama}: ${r.status}`);
      if ("missing" in r.body) assert.deepEqual(r.body.missing, ["SUPABASE_SERVICE_ROLE_KEY"], `${nama}, ${s.nama}: sebabnya disebut`);
      assert.ok(!RAHASIA.test(res.body) && !res.body.includes(isi.trim() || "\u0000"), `${nama}, ${s.nama}: isi variabel ikut ke jawaban`);
    }
    assert.equal(calls.length + aiCalls.length, 0, `${nama}: tidak boleh ada permintaan keluar`);
  }
  assert.deepEqual(log.filter((baris) => RAHASIA.test(baris) || baris.includes(jwtTiruan(isiJwt("anon")))), [], "isi variabel ikut ke log");
});

test("create-capsule dan send-due-emails: daftar missing selalu menyebut kunci yang salah, sekali saja, juga saat variabel lain kurang", async () => {
  const missing = async (fungsi, ubah) => denganEnv(ubah, async () => {
    resetCalls();
    const r = parse(await post(fungsi, fungsi === "create-capsule" ? kirim : {}));
    assert.equal(calls.length, 0, `${fungsi}: tidak boleh ada permintaan keluar`);
    return r.status === 501 ? r.body.missing : `status ${r.status}`;
  });
  const K = "SUPABASE_SERVICE_ROLE_KEY", anon = jwtTiruan(isiJwt("anon"));
  for (const [nama, salah] of [["JWT anon", anon], ["kunci browser", PUBLIK], ["sb_secret_ kosong", "sb_secret_"], ["hanya spasi", "  "], ["kosong", ""], ["tidak ada", undefined]]) {
    assert.deepEqual(await missing("create-capsule", { [K]: salah }), [K], nama);
    assert.deepEqual(await missing("create-capsule", { [K]: salah, SITE_URL: undefined }), [K, "SITE_URL"], nama);
    assert.deepEqual(await missing("create-capsule", { [K]: salah, SUPABASE_URL: undefined, SITE_URL: "" }), ["SUPABASE_URL", K, "SITE_URL"], nama);
    assert.deepEqual(await missing("send-due-emails", { [K]: salah }), [K], nama);
    assert.deepEqual(await missing("send-due-emails", { [K]: salah, RESEND_API_KEY: undefined, EMAIL_FROM: "" }), [K, "RESEND_API_KEY", "EMAIL_FROM"], nama);
  }
  // Kunci yang sah: daftarnya sama persis dengan versi tayang.
  for (const [, key] of KUNCI) {
    assert.deepEqual(await missing("create-capsule", { [K]: key, SITE_URL: undefined }), ["SITE_URL"]);
    assert.deepEqual(await missing("send-due-emails", { [K]: key, SUPABASE_URL: undefined, SITE_URL: undefined }), ["SUPABASE_URL", "SITE_URL"]);
  }
  // Fungsi yang memang tidak mengirim missing tetap begitu.
  await denganEnv({ [K]: anon }, async () => {
    assert.deepEqual(parse(await buka()).body, { error: "Backend belum dikonfigurasi" });
    assert.deepEqual(parse(await post("sender-login", { code: "ABC123" })).body, { error: "Backend belum dikonfigurasi" });
  });
});

// ── Dua penjaga teks untuk patch berikutnya. Ini pengaman tambahan saja; yang membuktikan header adalah tes perilaku di atas.
const berkasServer = () => {
  const akar = path.join(__dirname, "../netlify");
  return fs.readdirSync(akar, { recursive: true }).map(String).filter((f) => /\.[cm]?[jt]sx?$/.test(f))
    .map((f) => [f.replace(/\\/g, "/"), fs.readFileSync(path.join(akar, f), "utf8")]);
};

test("penjaga teks: kunci hanya dibaca di serviceKey(), dan header apikey hanya ditulis di serviceHeaders()", () => {
  const boleh = [
    /^lib\/shared\.js: const key = \(process\.env\.SUPABASE_SERVICE_ROLE_KEY \|\| ""\)\.trim\(\);$/,
    /^lib\/shared\.js: return key\.startsWith\("sb_secret_"\) \? \{ apikey: key \} : \{ apikey: key, Authorization: `Bearer \$\{key\}` \};$/,
    // Dua baris berikut hanya menyebut nama variabelnya, untuk daftar "missing". Nilainya tidak dibaca.
    /^lib\/shared\.js: const missingEnv = \(names\) => names\.filter\(\(name\) => !process\.env\[name\] \|\| \(name === "SUPABASE_SERVICE_ROLE_KEY" && !serviceKey\(\)\)\);$/,
    /^functions\/(create-capsule|send-due-emails)\.js: const required = \["SUPABASE_URL", /,
  ];
  const temuan = berkasServer().flatMap(([f, isi]) => isi.split(/\r?\n/)
    .filter((baris) => /\bapikey\b|SUPABASE_SERVICE_ROLE_KEY/i.test(baris) && !/^\s*(\/\/|\*)/.test(baris))
    .map((baris) => `${f}: ${baris.trim()}`));
  assert.deepEqual(temuan.filter((baris) => !boleh.some((pola) => pola.test(baris))), [],
    "pakai serviceHeaders() untuk REST atau storageHeaders() untuk Storage. Kalau memang bukan header kunci, tambahkan pengecualiannya di sini");
  assert.equal(temuan.filter((baris) => baris.startsWith("lib/shared.js: ")).length, 3, "shared.js: satu tempat membaca kunci, satu menulis apikey, satu menyebut namanya");
});

test("penjaga teks: setiap fetch ke /storage/v1 memakai storageHeaders()", () => {
  const panggilan = berkasServer().flatMap(([f, isi]) => [...isi.matchAll(/\bfetch\(/g)].map((m) => {
    let akhir = m.index + "fetch".length, dalam = 0;
    do { dalam += { "(": 1, ")": -1 }[isi[akhir]] || 0; akhir += 1; } while (dalam && akhir < isi.length);
    return `${f}: ${isi.slice(m.index, akhir)}`;
  })).filter((teks) => teks.includes("/storage/v1"));
  assert.ok(panggilan.length > 0, "harus ada fetch ke Storage");
  assert.deepEqual(panggilan.filter((teks) => !teks.includes("...storageHeaders()")).map((teks) => teks.split(/\r?\n/)[0]), [],
    "Storage mewajibkan Authorization, juga untuk kunci baru");
});

// L-03. Kesalahan yang tidak terlihat oleh penjaga teks tetap tertangkap, karena yang dinilai adalah permintaan akhirnya.
test("tiruannya ketat pada permintaan akhir: bentuk header apa pun, nama ganda, nilai yang ditimpa, dan pembungkus tidak lolos", async () => {
  const REST = "http://mock/sb/rest/v1/capsules", STORAGE = "http://mock/sb/storage/v1/object/list/capsule-images";
  const kirimKe = async (alamat, headers, lain = {}) => { resetCalls(); return (await fetch(alamat, { method: alamat === STORAGE ? "POST" : "GET", headers, ...lain })).status; };
  const ditolak = async (key, status, ...argumen) => {
    assert.equal(await kirimKe(...argumen), status);
    assert.throws(() => assertKeyHeaders(key), assert.AssertionError, "pemeriksaan permintaan akhir harus ikut menolak");
  };

  pakaiKunci(BARU);
  assert.equal(await kirimKe(REST, { apikey: BARU }), 200);
  assert.equal(await kirimKe(REST, new Headers({ APIKEY: BARU })), 200, "nama header tidak membedakan huruf besar");
  assert.equal(await kirimKe(REST, [["ApiKey", BARU]]), 200);
  assert.equal(await kirimKe(new Request(REST, { headers: { apikey: BARU } })), 200, "header yang dibawa objek Request ikut dibaca");
  assert.equal(await kirimKe(STORAGE, duaHeader(BARU)), 200);
  assertKeyHeaders(BARU);
  await ditolak(BARU, 401, REST, duaHeader(BARU)); // REST baru mendapat Bearer
  await ditolak(BARU, 401, REST, new Headers(duaHeader(BARU)));
  await ditolak(BARU, 401, new Request(REST, { headers: duaHeader(BARU) }));
  await ditolak(BARU, 400, STORAGE, { apikey: BARU }); // Storage kehilangan Authorization
  await ditolak(BARU, 401, STORAGE, { apikey: BARU, Authorization: `Bearer  ${BARU}` }); // nilainya harus sama persis
  await ditolak(BARU, 401, STORAGE, { ...shared.storageHeaders(), authorization: `Bearer ${BARU}` }); // nama ganda: nilainya menjadi "a, a"
  await ditolak(BARU, 401, REST, { ...shared.serviceHeaders(), APIKEY: BARU });
  await ditolak(BARU, 401, STORAGE, { ...shared.storageHeaders(), Authorization: "Bearer nilai-lain" }); // header tambahan sesudah spread
  await ditolak(BARU, 401, new Request(STORAGE, { method: "POST", headers: shared.storageHeaders() }), { apikey: BARU, Authorization: "Bearer nilai-lain" }); // ditimpa lewat options
  // Alamat disimpan di variabel dan dikirim lewat fungsi pembungkus: tidak terlihat penjaga teks, tetapi permintaannya tetap ditolak.
  const alamat = `${process.env.SUPABASE_URL}/storage/v1/bucket`, pembungkus = (tujuan, pilihan = {}) => fetch(tujuan, { ...pilihan, headers: { ...shared.serviceHeaders(), ...pilihan.headers } });
  resetCalls();
  assert.equal((await pembungkus(alamat, { method: "POST" })).status, 400);
  assert.throws(() => assertKeyHeaders(BARU), assert.AssertionError);
  resetCalls();
  assert.equal((await pembungkus(REST, { headers: { Authorization: `Bearer ${BARU}` } })).status, 401);
  assert.throws(() => assertKeyHeaders(BARU), assert.AssertionError);
  // Kunci Supabase yang terbawa ke layanan lain, atau ke alamat dan isi permintaan, juga tertangkap.
  resetCalls();
  await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: "Bearer resend-uji", "x-lain": BARU }, body: "{}" });
  await fetch(REST, { headers: { apikey: BARU } });
  assert.throws(() => assertKeyHeaders(BARU), /ikut terkirim ke POST api\.resend\.com/);
  resetCalls();
  await fetch(`${REST}?kunci=${BARU}`, { headers: { apikey: BARU } });
  assert.throws(() => assertKeyHeaders(BARU), /hanya boleh ada di header/);

  pakaiKunci(LAMA);
  for (const tujuan of [REST, STORAGE]) {
    assert.equal(await kirimKe(tujuan, duaHeader(LAMA)), 200);
    assertKeyHeaders(LAMA);
    await ditolak(LAMA, tujuan === STORAGE ? 400 : 401, tujuan, { apikey: LAMA }); // kunci lama tanpa Authorization: perilaku versi tayang berubah
    await ditolak(LAMA, 401, tujuan, { apikey: LAMA, Authorization: `Bearer ${LAMA}`, authorization: `Bearer ${LAMA}` });
    await ditolak(LAMA, 401, tujuan, { apikey: BARU, Authorization: `Bearer ${BARU}` });
  }
});

test("kunci kosong: 501 seperti sebelumnya, dengan daftar yang kurang", async () => {
  pakaiKunci(""); resetCalls();
  const r = parse(await post("create-capsule", kirim));
  assert.equal(r.status, 501);
  assert.deepEqual(r.body.missing, ["SUPABASE_SERVICE_ROLE_KEY"]);
  assert.equal(parse(await buka()).status, 501);
  assert.equal(parse(await post("send-due-emails", {})).status, 501);
  assert.equal(calls.length, 0);
});

// ── M-01 dan M-02. Storage gagal saat surat dibuka: surat tetap terbuka tanpa menunggu isi jawaban yang gagal, dan log hanya memuat
// nama operasi beserta status HTTP atau kode tetap. Isi jawaban, pesan galat, alamat, nomor surat, dan kunci tidak boleh ikut.
const PENANDA = "PRIVAT_UJI_934";
const TINGKAT_LOG = ["error", "warn", "log", "info", "debug", "trace"];
const tangkapLog = (t) => { const logs = []; for (const tingkat of TINGKAT_LOG) t.mock.method(console, tingkat, (...isi) => logs.push(isi)); return logs; };
const LABEL = { daftar: "get-capsule daftar foto", tautan: "get-capsule tautan foto" };

for (const [jenis, key] of KUNCI) {
  for (const op of ["daftar", "tautan"]) {
    for (const mode of ["macet", "ditolak", "putus", "json rusak"]) {
      test([jenis, LABEL[op], mode, "surat tetap terbuka dan log aman"].join(" / "), async (t) => {
        const logs = tangkapLog(t);
        const rahasia = [PENANDA, key, FOTO, CAPSULE].join(" ");
        pakaiKunci(key); resetCalls();
        let controller, timer, dibatalkan = false, ditarik = 0;
        const dibaca = [];
        pasangGangguan({ [op]: () => {
          if (mode === "putus") throw new TypeError(rahasia);
          if (mode === "json rusak") return new Response(rahasia);
          if (mode === "ditolak") return reply(403, { message: rahasia });
          // Status sudah datang, isinya tidak pernah selesai. highWaterMark 0: pull() hanya terpanggil kalau isinya DIBACA.
          const stream = new ReadableStream({
            start(c) { controller = c; },
            pull() { ditarik += 1; },
            cancel() { dibatalkan = true; return new Promise(() => {}); }, // pembatalannya pun tidak pernah selesai
          }, { highWaterMark: 0 });
          const response = new Response(stream, { status: 503 });
          for (const cara of ["text", "json", "arrayBuffer", "blob", "formData", "bytes"]) {
            if (typeof response[cara] === "function") response[cara] = () => { dibaca.push(cara); return new Promise(() => {}); };
          }
          return response;
        } });
        try {
          const hasil = await Promise.race([
            buka(),
            new Promise((_, tolak) => { timer = setTimeout(() => tolak(new Error("menunggu isi jawaban Storage yang gagal")), 2000); }), // pengaman saja
          ]);
          const r = parse(hasil);
          assert.equal(r.status, 200);
          assert.equal(r.body.message, capsuleRow.message);
          assert.equal(r.body.peek.photos, op === "daftar" ? 0 : 1);
          assert.deepEqual(r.body.images, []);
          for (const nilai of [PENANDA, key, FOTO]) assert.ok(!hasil.body.includes(nilai), "isi jawaban Storage ikut ke jawaban pengguna");
          const kode = { macet: 503, ditolak: 403, putus: "NETWORK_ERROR", "json rusak": "INVALID_RESPONSE" }[mode];
          assert.deepEqual(logs, [[LABEL[op], kode]], "tepat satu catatan: nama operasi dan status atau kode tetap");
          if (mode === "macet") {
            assert.deepEqual([ditarik, dibaca], [0, []], "isi jawaban yang gagal tidak boleh dibaca");
            assert.equal(dibatalkan, true, "sambungan yang tertahan dilepas");
          }
          assertKeyHeaders(key);
        } finally {
          clearTimeout(timer);
          if (controller && !dibatalkan) controller.close();
          pasangGangguan({});
        }
      });
    }
  }
}

test("surat terkunci: pesan dan foto tidak keluar, tautan foto tidak diminta, juga saat daftar foto gagal dan tertahan", async (t) => {
  const logs = tangkapLog(t);
  const sebelum = capsuleRow.open_at;
  capsuleRow.open_at = "9999-01-01T00:00:00Z";
  let controller;
  try {
    for (const [, key] of KUNCI) {
      pakaiKunci(key);
      // Daftar foto berhasil: jumlah foto boleh terlihat, isinya tidak.
      resetCalls(); logs.length = 0;
      let r = parse(await buka());
      assert.deepEqual([r.status, r.body.locked, r.body.message, r.body.images, r.body.peek.photos], [200, true, undefined, [], 1]);
      assert.deepEqual(urutan(), ["GET rest/v1/capsules", "POST storage/v1/object/list/capsule-images"], "tautan foto tidak diminta");
      assert.deepEqual(logs, []);
      // Daftar foto gagal dengan isi yang tertahan.
      pasangGangguan({ daftar: () => new Response(new ReadableStream({ start(c) { controller = c; } }), { status: 503 }) });
      resetCalls();
      let timer;
      const hasil = await Promise.race([buka(), new Promise((_, tolak) => { timer = setTimeout(() => tolak(new Error("menunggu isi jawaban Storage yang gagal")), 2000); })]).finally(() => clearTimeout(timer));
      r = parse(hasil);
      assert.deepEqual([r.status, r.body.locked, r.body.message, r.body.images, r.body.peek.photos], [200, true, undefined, [], 0]);
      assert.ok(!hasil.body.includes(capsuleRow.message));
      assert.ok(!calls.some((c) => c.path.includes("/object/sign/")), "tautan foto tidak diminta");
      assert.deepEqual(logs, [[LABEL.daftar, 503]]);
      assertKeyHeaders(key);
      pasangGangguan({});
    }
  } finally {
    capsuleRow.open_at = sebelum;
    pasangGangguan({});
    try { controller?.close(); } catch { /* sudah dibatalkan */ }
  }
});

// ── L-01. Jawaban 200 dari Storage belum tentu lengkap: tautan dibuat per foto. Yang sah tetap dipakai dengan urutannya; selisihnya
// dicatat sekali, sebagai jumlah berhasil/diminta saja.
const DUA_FOTO = () => reply(200, [{ name: "0.png" }, { name: "1.jpg" }]);
const T0 = `/object/sign/capsule-images/${CAPSULE}/0.png?token=nol`, T1 = `object/sign/capsule-images/${CAPSULE}/1.jpg?token=satu`; // T1 tanpa garis miring di depan
const U0 = `http://mock/sb/storage/v1${T0}`, U1 = `http://mock/sb/storage/v1/${T1}`;
const gagalItem = (nama) => ({ error: `${PENANDA} Either the object does not exist or you do not have access to it`, path: `${CAPSULE}/${nama}`, signedURL: null });
const SEBAGIAN = [
  ["dua foto, semua berhasil", [{ error: null, path: `${CAPSULE}/0.png`, signedURL: T0 }, { signedUrl: T1 }], [U0, U1], null],
  ["dua foto, yang pertama gagal", [gagalItem("0.png"), { signedUrl: T1 }], [U1], ["PARTIAL", "1/2"]],
  ["dua foto, yang kedua gagal", [{ signedURL: T0 }, gagalItem("1.jpg")], [U0], ["PARTIAL", "1/2"]],
  ["dua foto, semua gagal", [gagalItem("0.png"), gagalItem("1.jpg")], [], ["PARTIAL", "0/2"]],
  ["hasil lebih pendek dari permintaan", [{ signedURL: T0 }], [U0], ["PARTIAL", "1/2"]],
  ["hasil kosong", [], [], ["PARTIAL", "0/2"]],
  ["tautan bukan teks di salah satu foto", [{ signedURL: { [PENANDA]: 1 } }, { signedURL: T1 }], [U1], ["PARTIAL", "1/2"]],
  ["isi daftar bukan objek tautan", [PENANDA, 7, null, [PENANDA]], [], ["PARTIAL", "0/2"]],
  ["jawaban 200 bukan daftar", { message: PENANDA, signedURL: T0 }, [], ["INVALID_RESPONSE", "0/2"]],
  ["jawaban 200 null", null, [], ["INVALID_RESPONSE", "0/2"]],
];
for (const [jenis, key] of KUNCI) {
  test(`${jenis} / tautan foto: yang berhasil tetap dipakai, yang gagal dicatat sebagai jumlah saja`, async (t) => {
    const logs = tangkapLog(t);
    pakaiKunci(key);
    try {
      for (const [nama, jawaban, images, catatan] of SEBAGIAN) {
        pasangGangguan({ daftar: DUA_FOTO, tautan: () => new Response(JSON.stringify(jawaban), { status: 200 }) });
        resetCalls(); logs.length = 0;
        const hasil = await buka(), r = parse(hasil);
        assert.equal(r.status, 200, nama);
        assert.equal(r.body.message, capsuleRow.message, nama);
        assert.equal(r.body.peek.photos, 2, nama);
        assert.deepEqual(r.body.images, images, nama);
        assert.deepEqual(logs, catatan ? [[LABEL.tautan, ...catatan]] : [], nama);
        assert.ok(!hasil.body.includes(PENANDA) && !JSON.stringify(logs).includes(PENANDA), `${nama}: pesan galat Storage ikut keluar`);
        assert.deepEqual(JSON.parse(calls[2].body).paths, [`${CAPSULE}/0.png`, `${CAPSULE}/1.jpg`], nama);
        assertKeyHeaders(key);
      }
    } finally { pasangGangguan({}); }
  });
}

test("tanpa foto adalah keadaan biasa: tautan tidak diminta dan tidak ada catatan; daftar foto yang bukan daftar dicatat", async (t) => {
  const logs = tangkapLog(t);
  pakaiKunci(BARU);
  try {
    for (const [nama, jawaban, catatan] of [
      ["tidak ada foto", [], []],
      ["hanya berkas yang bukan foto", [{ name: "catatan.txt" }, { name: ".emptyFolderPlaceholder" }, { id: null }, null], []],
      ["jawaban 200 bukan daftar", { message: PENANDA }, [[LABEL.daftar, "INVALID_RESPONSE"]]],
    ]) {
      pasangGangguan({ daftar: () => reply(200, jawaban) });
      resetCalls(); logs.length = 0;
      const hasil = await buka(), r = parse(hasil);
      assert.deepEqual([r.status, r.body.message, r.body.peek.photos, r.body.images], [200, capsuleRow.message, 0, []], nama);
      assert.deepEqual(urutan(), ["GET rest/v1/capsules", "POST storage/v1/object/list/capsule-images"], nama);
      assert.deepEqual(logs, catatan, nama);
      assert.ok(!hasil.body.includes(PENANDA), nama);
    }
  } finally { pasangGangguan({}); }
});
