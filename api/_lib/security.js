/*
  security.js: passwords, sign-in cookies and limits on guessing.
  It uses Node's built-in crypto module, so there is nothing extra to install.
*/
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { readAccounts, updateAccounts } from "./storage.js";
import { HttpError } from "./http.js";

const scryptAsync = promisify(scrypt);
const COOKIE_NAME = "codeup_session";
const SESSION_DAYS = 30;
const MAX_SESSIONS = 5; // Devices that one person can be signed in on.

/* ---------- Passwords ---------- */

/*
  We never store the password. We store a "hash": a scrambled version that
  cannot be turned back. The random "salt" gives two people with the same
  password different hashes. scrypt is slow on purpose, which makes guessing
  billions of passwords impractical.
*/
export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = await scryptAsync(password, salt, 64);
  return `${salt}:${hash.toString("hex")}`;
}

// Used when the email is unknown, so that both failures take equally long and
// nobody can discover which emails have accounts by timing the reply.
const FAKE_HASH = `${"0".repeat(32)}:${"0".repeat(128)}`;

export async function checkPassword(password, storedHash) {
  const [salt, expectedHex] = (storedHash || FAKE_HASH).split(":");
  const actual = await scryptAsync(password, salt, 64); // Hash the attempt the same way.
  const matches = timingSafeEqual(actual, Buffer.from(expectedHex, "hex"));
  return matches && Boolean(storedHash);
}

/* ---------- Sessions: staying signed in ---------- */

const sha256 = text => createHash("sha256").update(text).digest("hex");

/*
  Cookie settings:
    HttpOnly      page scripts cannot read the cookie
    SameSite=Lax  other websites cannot send requests using it
    Secure        only sent over https (Vercel always uses https)
*/
function cookieHeader(value, maxAgeSeconds) {
  const secure = process.env.VERCEL ? "; Secure" : "";
  return `${COOKIE_NAME}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`;
}

function readToken(req) {
  // Browsers send cookies as one string: "first=1; second=2".
  for (const part of (req.headers.cookie || "").split(";")) {
    const [name, value] = part.trim().split("=");
    if (name === COOKIE_NAME) return value;
  }
  return null;
}

/*
  Signing in is like getting a wristband. The browser keeps the random token,
  and we store only its hash, so nobody can sign in using our saved files.
  createSession adds the wristband to an account that is about to be saved.
*/
export function createSession(user) {
  const token = randomBytes(32).toString("hex");
  const session = { hash: sha256(token), expires: Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000 };
  const current = user.sessions.filter(item => item.expires > Date.now()); // Drop old ones.
  user.sessions = [...current, session].slice(-MAX_SESSIONS);
  return token;
}

export function sendSession(res, token) {
  res.setHeader("Set-Cookie", cookieHeader(token, SESSION_DAYS * 24 * 60 * 60));
}

const findSession = (user, hash) => user.sessions.find(item => item.hash === hash && item.expires > Date.now());

// Returns the signed-in user, or null for a guest.
export async function getUser(req) {
  const token = readToken(req);
  if (!token) return null;
  const hash = sha256(token);
  return (await readAccounts()).users.find(user => findSession(user, hash)) || null;
}

export async function endSession(req, res, signedInUser) {
  if (signedInUser) {
    const hash = sha256(readToken(req));
    await updateAccounts(accounts => {
      const user = accounts.users.find(item => item.id === signedInUser.id);
      user.sessions = user.sessions.filter(item => item.hash !== hash);
    });
  }
  res.setHeader("Set-Cookie", cookieHeader("", 0)); // Max-Age=0 deletes the cookie.
}

/* ---------- Slowing down guessing ---------- */

const WINDOW = 15 * 60 * 1000; // 15 minutes
const attempts = new Map();

// Allows `limit` tries for each key in 15 minutes, then refuses. The list lives
// in this server's memory, so a restart clears it. That still stops fast guessing.
export function limitAttempts(key, limit) {
  const now = Date.now();
  if (attempts.size > 5000) attempts.clear(); // Never let the list grow forever.
  const recent = (attempts.get(key) || []).filter(time => now - time < WINDOW);
  attempts.set(key, [...recent, now]);
  if (recent.length >= limit) throw new HttpError(429, "Too many tries. Please wait 15 minutes and try again.");
}

// The visitor's network address. Vercel fills in this header itself.
export function visitorAddress(req) {
  return (req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
}
