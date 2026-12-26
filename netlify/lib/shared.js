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

// ── Supabase dengan kunci service_role (hanya di server).
const configured = () => Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

async function supabase(path, options = {}) {
  const base = process.env.SUPABASE_URL.replace(/\/$/, "");
  const res = await fetch(`${base}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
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

module.exports = { json, wait, parseBody, configured, supabase, rpc, digest, createSession, verifySession };
