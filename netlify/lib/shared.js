const crypto = require("crypto");

const json = (statusCode, body) => ({
  statusCode,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  body: JSON.stringify(body),
});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function parseBody(event) {
  try {
    const body = JSON.parse(event.body || "{}");
    return body && typeof body === "object" ? body : null;
  } catch {
    return null;
  }
}

// ── Supabase dengan kunci server (hanya di server). Nama variabelnya tetap SUPABASE_SERVICE_ROLE_KEY. Isinya boleh dua macam:
//   - kunci baru: sb_secret_ diikuti huruf, angka, "_" atau "-" (aturan yang sama dipakai kotak uji 4b di rancangan);
//   - kunci lama: JWT tiga bagian yang isinya menyebut role "service_role".
// Spasi dan baris baru di ujungnya dibuang. Isi lain dianggap belum dikonfigurasi (501) tanpa menghubungi Supabase: kunci browser
// (sb_publishable_...), JWT anon atau authenticated, sb_secret_ tanpa isi, awalan sb_ lain, teks sembarang, dan nilai yang terpotong
// atau berisi baris baru (fetch akan melempar galat yang memuat kuncinya utuh, dan galat itu masuk ke log).
// Yang diperiksa hanya bentuknya, untuk menangkap salah tempel. Tanda tangan dan masa berlaku TIDAK diperiksa: itu urusan Supabase.
const NEW_KEY = /^sb_secret_[A-Za-z0-9_-]+$/;
const JWT_SHAPE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const jwtPart = (part) => {
  try {
    const value = JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
};
const isServiceRoleJwt = (key) => {
  if (!JWT_SHAPE.test(key)) return false;
  const [header, payload] = key.split(".");
  return typeof jwtPart(header).alg === "string" && jwtPart(payload).role === "service_role";
};
const serviceKey = () => {
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  return NEW_KEY.test(key) || isServiceRoleJwt(key) ? key : "";
};
const configured = () => Boolean(process.env.SUPABASE_URL && serviceKey());
// Untuk daftar "missing" di jawaban 501: nama yang kosong, ditambah nama variabel kunci kalau ada isinya tetapi bukan kunci server.
const missingEnv = (names) => names.filter((name) => !process.env[name] || (name === "SUPABASE_SERVICE_ROLE_KEY" && !serviceKey()));

// Header kunci hanya ditulis di dua fungsi ini (dijaga tests/kunci-api.test.js).
// REST (/rest/v1): kunci lama di apikey dan Authorization, persis seperti sebelumnya. Kunci baru (sb_secret_...) bukan JWT, jadi hanya di
// apikey, sesuai dokumentasi Supabase.
function serviceHeaders() {
  const key = serviceKey();
  return key.startsWith("sb_secret_") ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` };
}
// Storage (/storage/v1): selalu di dua header, juga untuk kunci baru, karena server Storage mewajibkan Authorization. Supabase menerima
// kunci baru di sana asal nilainya sama persis dengan apikey; supabase-js mengirimnya dengan cara yang sama.
const storageHeaders = () => ({ ...serviceHeaders(), Authorization: `Bearer ${serviceKey()}` });

async function supabase(path, options = {}) {
  const base = process.env.SUPABASE_URL.replace(/\/$/, "");
  const res = await fetch(`${base}/rest/v1/${path}`, {
    ...options,
    headers: {
      ...serviceHeaders(),
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

const rpc = (name, args) => supabase(`rpc/${name}`, { method: "POST", body: JSON.stringify(args) });

// ── Sesi owner: token bertanda tangan, kunci diturunkan dari ADMIN_PASSWORD.
// Mengganti ADMIN_PASSWORD otomatis membatalkan semua sesi lama.
const SESSION_MS = 8 * 60 * 60 * 1000;
const digest = (value) => crypto.createHash("sha256").update(String(value)).digest();
const sign = (payload) =>
  crypto.createHmac("sha256", digest(`capsuleme-owner-session:${process.env.ADMIN_PASSWORD}`)).update(payload).digest("base64url");

function createSession() {
  const payload = `owner.${Date.now() + SESSION_MS}`;
  return `${payload}.${sign(payload)}`;
}

function verifySession(event) {
  if (!process.env.ADMIN_PASSWORD) return false;
  const header = event.headers?.authorization || event.headers?.Authorization || "";
  const [role, expires, signature, extra] = header.replace(/^Bearer /, "").split(".");
  if (role !== "owner" || !/^\d+$/.test(expires || "") || !signature || extra !== undefined) return false;
  if (!crypto.timingSafeEqual(digest(signature), digest(sign(`${role}.${expires}`)))) return false;
  return Number(expires) > Date.now();
}

module.exports = { json, wait, parseBody, configured, missingEnv, serviceHeaders, storageHeaders, supabase, rpc, digest, createSession, verifySession };
