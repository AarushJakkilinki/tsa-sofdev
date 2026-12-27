/*
  CodeUp local API
  Uses Node's built-in HTTP, crypto, and SQLite modules so no package install is needed.
  Bind to localhost by default; deploy behind HTTPS and a hardened isolated runner in production.
*/
import { createServer } from "node:http";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

// Settings: where files live, which address to use, and the limits we enforce.
const ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)));
const DATA_DIR = join(ROOT, "data");
const DB_PATH = process.env.CODEUP_DB_PATH ? resolve(process.env.CODEUP_DB_PATH) : join(DATA_DIR, "codeup.sqlite");
const HOST = process.env.HOST || "127.0.0.1";
const PORT = Number(process.env.PORT || 5000);
const SESSION_DAYS = 14;
const MAX_BODY_BYTES = 100_000;
const LEARNING_GOALS = new Set(["JavaScript", "HTML & CSS", "Python", "SQL", "Code Reading"]);
const DEV_FRONTEND_ORIGINS = new Set(["http://127.0.0.1:5500", "http://localhost:5500"]);
// What every brand-new account begins with.
const STARTING_STATE = {
  xp: 0,
  currency: 0,
  streak: 0,
  progress: {},
  badges: [],
  mode: "Peaceful Builder",
  settings: {
    theme: "light",
    audio: true,
    notifications: true,
    reducedMotion: false,
    badgeVisibility: "private",
    onlineStatus: false
  },
  townsByMode: {
    peaceful: [
      { type: "town-hall", name: "Town Hall", level: 1 },
      { type: "cottage", name: "Coder Cottage", level: 1 }
    ],
    defense: [
      { type: "defense-core", name: "Village Keep", level: 1 },
      { type: "archer-tower", name: "Archer Tower", level: 1 }
    ]
  }
};

/*
  Open the database file and create the tables if they do not exist yet.
  "REFERENCES users ... ON DELETE CASCADE" removes a user's rows along with the user.
*/
mkdirSync(DATA_DIR, { recursive: true });
const database = new DatabaseSync(DB_PATH);
database.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL COLLATE NOCASE UNIQUE,
    email TEXT NOT NULL COLLATE NOCASE UNIQUE,
    display_name TEXT NOT NULL,
    learning_goal TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS user_state (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    state_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sandbox_snippets (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    language TEXT NOT NULL,
    code TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS friend_requests (
    id TEXT PRIMARY KEY,
    sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'rejected')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(sender_id, recipient_id),
    CHECK(sender_id <> recipient_id)
  );
  CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
  CREATE INDEX IF NOT EXISTS friend_recipient_status ON friend_requests(recipient_id, status);
`);
database.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(Date.now());

// Remembers recent sign-in tries for each network address, to slow down guessing.
const authAttempts = new Map();
// Tells the browser what kind of file it is receiving.
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8"
};

// Sends a JSON reply. "no-store" stops browsers from caching private data.
function sendJson(response, status, body, extraHeaders = {}) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "same-origin",
    "X-Frame-Options": "DENY",
    ...extraHeaders
  });
  response.end(JSON.stringify(body));
}

// Tells the browser to load code only from this site and never show it inside another.
function setSecurityHeaders(response) {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Referrer-Policy", "same-origin");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
  );
}

// Lets VS Code Live Server (port 5500) talk to this server during development.
function setCorsHeaders(request, response) {
  const origin = request.headers.origin;
  if (!DEV_FRONTEND_ORIGINS.has(origin)) return;
  response.setHeader("Access-Control-Allow-Origin", origin);
  response.setHeader("Access-Control-Allow-Credentials", "true");
  response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");
  response.setHeader("Vary", "Origin");
}

// Turns the browser's cookie text ("a=1; b=2") into a Map.
function readCookies(request) {
  const cookies = new Map();
  for (const part of (request.headers.cookie || "").split(";")) {
    const separator = part.indexOf("=");
    if (separator > 0) {
      const key = part.slice(0, separator).trim();
      const rawValue = part.slice(separator + 1).trim();
      try { cookies.set(key, decodeURIComponent(rawValue)); }
      catch { cookies.set(key, ""); }
    }
  }
  return cookies;
}

// Only a hash of the sign-in token is stored, so a leaked database cannot sign anyone in.
function tokenDigest(token) {
  return createHash("sha256").update(token).digest("hex");
}

// HttpOnly hides the cookie from page scripts. SameSite stops other sites from using it.
function cookieHeader(value, maxAge) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `codeup_session=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`;
}

// Picks the fields that are safe to send. The email and password hash stay on the server.
function publicUser(row) {
  return {
    id: row.id,
    username: row.username,
    name: row.display_name,
    goal: row.learning_goal
  };
}

// Signing in: make a random token, store its hash, and return the token for the cookie.
function createSession(userId) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  database.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)"
  ).run(tokenDigest(token), userId, expiresAt, new Date().toISOString());
  return { token, expiresAt };
}

// Finds who is asking by looking up their cookie. Returns null for guests.
function currentUser(request) {
  const token = readCookies(request).get("codeup_session");
  if (!token) return null;
  const session = database.prepare(`
    SELECT users.*, sessions.expires_at
    FROM sessions JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ?
  `).get(tokenDigest(token));
  if (!session) return null;
  if (session.expires_at <= Date.now()) {
    database.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenDigest(token));
    return null;
  }
  return session;
}

// Protects private routes: guests get a 401 reply and the route stops.
function requireUser(request, response) {
  const user = currentUser(request);
  if (!user) sendJson(response, 401, { error: "Please sign in to continue." });
  return user;
}

// Collects the request in chunks, refuses huge ones, and converts the JSON to an object.
async function readJson(request) {
  let size = 0;
  const chunks = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      const error = new Error("Request body is too large.");
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new Error("JSON body must be an object.");
    }
    return body;
  } catch {
    const error = new Error("Send a valid JSON object request body.");
    error.status = 400;
    throw error;
  }
}

// Refuses changes that were sent from another website.
function validateOrigin(request) {
  const origin = request.headers.origin;
  if (!origin) return true;
  if (DEV_FRONTEND_ORIGINS.has(origin)) return true;
  try {
    return new URL(origin).host.toLowerCase() === String(request.headers.host || "").toLowerCase();
  } catch {
    return false;
  }
}

// Returns true after 20 account attempts from one address within 10 minutes.
function authRateLimited(request) {
  const key = request.socket.remoteAddress || "unknown";
  const now = Date.now();
  const recent = (authAttempts.get(key) || []).filter(time => now - time < 10 * 60 * 1000);
  recent.push(now);
  authAttempts.set(key, recent);
  if (authAttempts.size > 1000) {
    for (const [address, attempts] of authAttempts) {
      if (!attempts.some(time => now - time < 10 * 60 * 1000)) authAttempts.delete(address);
    }
  }
  return recent.length > 20;
}

// Scrambles a password one way. The random salt makes equal passwords look different.
function hashPassword(password, salt) {
  return scryptSync(password, salt, 64).toString("hex");
}

// Password rule: 10 to 128 characters.
function validPassword(password) {
  return typeof password === "string" && password.length >= 10 && password.length <= 128;
}

// Gives an account its starting progress if it has none.
function ensureDefaultState(userId) {
  database.prepare(
    "INSERT OR IGNORE INTO user_state (user_id, state_json, updated_at) VALUES (?, ?, ?)"
  ).run(userId, JSON.stringify(STARTING_STATE), new Date().toISOString());
}

// Serves website files, but only those on this list. server.js and the database stay private.
async function serveStatic(pathname, response) {
  const fileName = pathname === "/" ? "index.html" : pathname.slice(1);
  if (!["index.html", "style.css", "theme.js", "script.js", "state.js", "ui.js", "town-art.js", "player.js", "lessons.js", "games.js", "account.js", "projects.js", "sandbox-runner.js", "sandbox-engines.js", "curriculum-data.js"].includes(fileName)) {
    sendJson(response, 404, { error: "Not found." });
    return;
  }
  const filePath = resolve(ROOT, fileName);
  if (!filePath.startsWith(ROOT + sep)) {
    sendJson(response, 404, { error: "Not found." });
    return;
  }
  try {
    const content = readFileSync(filePath);
    response.writeHead(200, {
      "Content-Type": mimeTypes[extname(filePath)],
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff"
    });
    response.end(content);
  } catch {
    sendJson(response, 404, { error: "App file not found." });
  }
}

/*
  Answers every /api/ address. Each block below is one route, and each follows the
  same steps: check who is asking, check the data, use the database, send a reply.
  The "?" marks in the SQL are filled in safely, which prevents SQL injection.
*/
async function handleApi(request, response, url) {
  const { pathname } = url;
  const method = request.method;

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method) && !validateOrigin(request)) {
    sendJson(response, 403, { error: "Request origin was not accepted." });
    return;
  }

  // Sign up: check every field, save the account, then sign the person in.
  if (method === "POST" && pathname === "/api/auth/register") {
    if (authRateLimited(request)) {
      sendJson(response, 429, { error: "Too many account attempts. Wait a few minutes and try again." });
      return;
    }
    const body = await readJson(request);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const goal = body.goal;
    if (name.length < 1 || name.length > 24) {
      sendJson(response, 400, { error: "Display name must be 1–24 characters." });
      return;
    }
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
      sendJson(response, 400, { error: "Username must be 3–20 letters, numbers, or underscores." });
      return;
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      sendJson(response, 400, { error: "Enter a valid email address." });
      return;
    }
    if (!validPassword(body.password)) {
      sendJson(response, 400, { error: "Password must be 10–128 characters." });
      return;
    }
    if (!LEARNING_GOALS.has(goal)) {
      sendJson(response, 400, { error: "Select a supported learning path." });
      return;
    }

    // Everything is valid, so save the account with a hashed password.
    const salt = randomBytes(16).toString("hex");
    const userId = randomBytes(16).toString("hex");
    try {
      database.prepare(`
        INSERT INTO users (id, username, email, display_name, learning_goal, password_salt, password_hash, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(userId, username, email, name, goal, salt, hashPassword(body.password, salt), new Date().toISOString());
    } catch (error) {
      if (String(error.message).includes("UNIQUE")) {
        sendJson(response, 409, { error: "That username or email is already registered." });
      } else {
        throw error;
      }
      return;
    }
    ensureDefaultState(userId);
    const session = createSession(userId);
    const row = database.prepare("SELECT * FROM users WHERE id = ?").get(userId);
    sendJson(response, 201, { user: publicUser(row) }, {
      "Set-Cookie": cookieHeader(session.token, SESSION_DAYS * 24 * 60 * 60)
    });
    return;
  }

  // Sign in: unknown emails do the same work and get the same message as wrong passwords.
  if (method === "POST" && pathname === "/api/auth/login") {
    if (authRateLimited(request)) {
      sendJson(response, 429, { error: "Too many sign-in attempts. Wait a few minutes and try again." });
      return;
    }
    const body = await readJson(request);
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (password.length > 128) {
      sendJson(response, 400, { error: "Password must be 128 characters or fewer." });
      return;
    }
    const row = database.prepare("SELECT * FROM users WHERE email = ? COLLATE NOCASE").get(email);
    const candidate = row ? hashPassword(password, row.password_salt) : hashPassword(password, "codeup-invalid-login-salt");
    const matches = row && Buffer.from(candidate, "hex").length === Buffer.from(row.password_hash, "hex").length
      && timingSafeEqual(Buffer.from(candidate, "hex"), Buffer.from(row.password_hash, "hex"));
    if (!matches) {
      sendJson(response, 401, { error: "Email or password is incorrect." });
      return;
    }
    const session = createSession(row.id);
    sendJson(response, 200, { user: publicUser(row) }, {
      "Set-Cookie": cookieHeader(session.token, SESSION_DAYS * 24 * 60 * 60)
    });
    return;
  }

  // Sign out: delete the session and clear the cookie.
  if (method === "POST" && pathname === "/api/auth/logout") {
    const token = readCookies(request).get("codeup_session");
    if (token) database.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenDigest(token));
    sendJson(response, 200, { ok: true }, { "Set-Cookie": cookieHeader("", 0) });
    return;
  }

  // Who am I? A null user tells the page to use guest mode.
  if (method === "GET" && pathname === "/api/auth/me") {
    const user = currentUser(request);
    sendJson(response, 200, { user: user ? publicUser(user) : null });
    return;
  }

  // Read the signed-in person's profile.
  if (method === "GET" && pathname === "/api/profile") {
    const user = requireUser(request, response);
    if (!user) return;
    sendJson(response, 200, { user: publicUser(user) });
    return;
  }

  // Change the name, username or learning goal from Settings.
  if (method === "PUT" && pathname === "/api/profile") {
    const user = requireUser(request, response);
    if (!user) return;
    const body = await readJson(request);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const username = typeof body.username === "string" ? body.username.trim() : "";
    if (name.length < 1 || name.length > 24 || !/^[A-Za-z0-9_]{3,20}$/.test(username) || !LEARNING_GOALS.has(body.goal)) {
      sendJson(response, 400, { error: "Check your name, username, and learning path." });
      return;
    }
    try {
      database.prepare("UPDATE users SET display_name = ?, username = ?, learning_goal = ? WHERE id = ?")
        .run(name, username, body.goal, user.id);
    } catch (error) {
      if (String(error.message).includes("UNIQUE")) {
        sendJson(response, 409, { error: "That username is already in use." });
      } else {
        throw error;
      }
      return;
    }
    sendJson(response, 200, { user: publicUser(database.prepare("SELECT * FROM users WHERE id = ?").get(user.id)) });
    return;
  }

  // Load saved progress: XP, coins, lessons and town.
  if (method === "GET" && pathname === "/api/state") {
    const user = requireUser(request, response);
    if (!user) return;
    ensureDefaultState(user.id);
    const row = database.prepare("SELECT state_json FROM user_state WHERE user_id = ?").get(user.id);
    sendJson(response, 200, { state: JSON.parse(row.state_json) });
    return;
  }

  // Save progress. ON CONFLICT updates the row when one already exists.
  if (method === "PUT" && pathname === "/api/state") {
    const user = requireUser(request, response);
    if (!user) return;
    const body = await readJson(request);
    if (!body.state || typeof body.state !== "object" || Array.isArray(body.state)) {
      sendJson(response, 400, { error: "App state must be a JSON object." });
      return;
    }
    const stateJson = JSON.stringify(body.state);
    if (Buffer.byteLength(stateJson, "utf8") > 50_000) {
      sendJson(response, 413, { error: "Saved app state is too large." });
      return;
    }
    database.prepare(`
      INSERT INTO user_state (user_id, state_json, updated_at) VALUES (?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at
    `).run(user.id, stateJson, new Date().toISOString());
    sendJson(response, 200, { saved: true });
    return;
  }

  // List the code this person saved in the Playground.
  if (method === "GET" && pathname === "/api/sandbox/snippets") {
    const user = requireUser(request, response);
    if (!user) return;
    const snippets = database.prepare(`
      SELECT id, title, language, code, created_at, updated_at
      FROM sandbox_snippets WHERE user_id = ? ORDER BY updated_at DESC
    `).all(user.id);
    sendJson(response, 200, { snippets });
    return;
  }

  // Save a new piece of code.
  if (method === "POST" && pathname === "/api/sandbox/snippets") {
    const user = requireUser(request, response);
    if (!user) return;
    const body = await readJson(request);
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const code = typeof body.code === "string" ? body.code : "";
    if (title.length < 1 || title.length > 48 || !LEARNING_GOALS.has(body.language) || code.length > 20_000) {
      sendJson(response, 400, { error: "Use a title up to 48 characters, a supported path, and code under 20,000 characters." });
      return;
    }
    const id = randomBytes(16).toString("hex");
    const now = new Date().toISOString();
    database.prepare(`
      INSERT INTO sandbox_snippets (id, user_id, title, language, code, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, user.id, title, body.language, code, now, now);
    sendJson(response, 201, { snippet: { id, title, language: body.language, code, created_at: now, updated_at: now } });
    return;
  }

  // The next two routes contain a snippet id, for example /api/sandbox/snippets/3fa2.
  const snippetAction = pathname.match(/^\/api\/sandbox\/snippets\/([a-f0-9]+)$/);
  // Update a snippet. "AND user_id = ?" means people can only change their own.
  if (method === "PUT" && snippetAction) {
    const user = requireUser(request, response);
    if (!user) return;
    const body = await readJson(request);
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const code = typeof body.code === "string" ? body.code : "";
    if (title.length < 1 || title.length > 48 || !LEARNING_GOALS.has(body.language) || code.length > 20_000) {
      sendJson(response, 400, { error: "Use a title up to 48 characters, a supported path, and code under 20,000 characters." });
      return;
    }
    const result = database.prepare(`
      UPDATE sandbox_snippets SET title = ?, language = ?, code = ?, updated_at = ?
      WHERE id = ? AND user_id = ?
    `).run(title, body.language, code, new Date().toISOString(), snippetAction[1], user.id);
    if (!result.changes) {
      sendJson(response, 404, { error: "Private snippet not found." });
      return;
    }
    sendJson(response, 200, { saved: true });
    return;
  }

  // Delete a snippet, with the same ownership check.
  if (method === "DELETE" && snippetAction) {
    const user = requireUser(request, response);
    if (!user) return;
    const result = database.prepare("DELETE FROM sandbox_snippets WHERE id = ? AND user_id = ?")
      .run(snippetAction[1], user.id);
    if (!result.changes) {
      sendJson(response, 404, { error: "Private snippet not found." });
      return;
    }
    sendJson(response, 200, { deleted: true });
    return;
  }

  // Three lists for the Community page: friends, requests received, requests sent.
  if (method === "GET" && pathname === "/api/friends") {
    const user = requireUser(request, response);
    if (!user) return;
    const friends = database.prepare(`
      SELECT users.id, users.username, users.display_name AS name, friend_requests.updated_at
      FROM friend_requests
      JOIN users ON users.id = CASE
        WHEN friend_requests.sender_id = ? THEN friend_requests.recipient_id
        ELSE friend_requests.sender_id END
      WHERE friend_requests.status = 'accepted'
        AND (friend_requests.sender_id = ? OR friend_requests.recipient_id = ?)
      ORDER BY users.username COLLATE NOCASE
    `).all(user.id, user.id, user.id);
    const incoming = database.prepare(`
      SELECT friend_requests.id, users.username, users.display_name AS name, friend_requests.created_at
      FROM friend_requests JOIN users ON users.id = friend_requests.sender_id
      WHERE friend_requests.recipient_id = ? AND friend_requests.status = 'pending'
      ORDER BY friend_requests.created_at
    `).all(user.id);
    const outgoing = database.prepare(`
      SELECT users.username, users.display_name AS name, friend_requests.created_at
      FROM friend_requests JOIN users ON users.id = friend_requests.recipient_id
      WHERE friend_requests.sender_id = ? AND friend_requests.status = 'pending'
      ORDER BY friend_requests.created_at
    `).all(user.id);
    sendJson(response, 200, { friends, incoming, outgoing });
    return;
  }

  // Send a friend request: find the person, check for an existing request, then save it.
  if (method === "POST" && pathname === "/api/friend-requests") {
    const user = requireUser(request, response);
    if (!user) return;
    const body = await readJson(request);
    const username = typeof body.username === "string" ? body.username.trim() : "";
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
      sendJson(response, 400, { error: "Enter a valid username." });
      return;
    }
    const recipient = database.prepare("SELECT id FROM users WHERE username = ? COLLATE NOCASE").get(username);
    if (!recipient) {
      sendJson(response, 404, { error: "No CodeUp user has that username." });
      return;
    }
    if (recipient.id === user.id) {
      sendJson(response, 400, { error: "You cannot add yourself as a friend." });
      return;
    }
    const existing = database.prepare(`
      SELECT id, status FROM friend_requests
      WHERE (sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?)
    `).get(user.id, recipient.id, recipient.id, user.id);
    if (existing?.status === "accepted") {
      sendJson(response, 409, { error: "You are already friends." });
      return;
    }
    if (existing?.status === "pending") {
      sendJson(response, 409, { error: "A friend request already exists." });
      return;
    }
    const now = new Date().toISOString();
    if (existing?.status === "rejected") {
      database.prepare(`
        UPDATE friend_requests SET sender_id = ?, recipient_id = ?, status = 'pending', created_at = ?, updated_at = ?
        WHERE id = ?
      `).run(user.id, recipient.id, now, now, existing.id);
    } else {
      database.prepare(`
        INSERT INTO friend_requests (id, sender_id, recipient_id, status, created_at, updated_at)
        VALUES (?, ?, ?, 'pending', ?, ?)
      `).run(randomBytes(16).toString("hex"), user.id, recipient.id, now, now);
    }
    sendJson(response, 201, { sent: true });
    return;
  }

  // Accept or decline. "recipient_id = ?" means only the person asked can answer.
  const requestAction = pathname.match(/^\/api\/friend-requests\/([a-f0-9]+)\/respond$/);
  if (method === "POST" && requestAction) {
    const user = requireUser(request, response);
    if (!user) return;
    const body = await readJson(request);
    if (!["accepted", "rejected"].includes(body.status)) {
      sendJson(response, 400, { error: "Choose accept or reject." });
      return;
    }
    const result = database.prepare(`
      UPDATE friend_requests SET status = ?, updated_at = ?
      WHERE id = ? AND recipient_id = ? AND status = 'pending'
    `).run(body.status, new Date().toISOString(), requestAction[1], user.id);
    if (!result.changes) {
      sendJson(response, 404, { error: "That pending friend request was not found." });
      return;
    }
    sendJson(response, 200, { updated: true });
    return;
  }

  // Remove a friend, whichever of the two people sent the original request.
  const friendAction = pathname.match(/^\/api\/friends\/([a-f0-9]+)$/);
  if (method === "DELETE" && friendAction) {
    const user = requireUser(request, response);
    if (!user) return;
    const result = database.prepare(`
      DELETE FROM friend_requests
      WHERE status = 'accepted' AND
      ((sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?))
    `).run(user.id, friendAction[1], friendAction[1], user.id);
    if (!result.changes) {
      sendJson(response, 404, { error: "Friend not found." });
      return;
    }
    sendJson(response, 200, { removed: true });
    return;
  }

  sendJson(response, 404, { error: "API route not found." });
}

/*
  The front door: every request arrives here. API addresses go to handleApi and
  everything else is treated as a website file. Unexpected errors are logged here,
  and the visitor sees only a general message.
*/
const server = createServer(async (request, response) => {
  setSecurityHeaders(response);
  setCorsHeaders(request, response);
  try {
    const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
    if (url.pathname.startsWith("/api/")) {
      if (request.method === "OPTIONS") {
        if (!DEV_FRONTEND_ORIGINS.has(request.headers.origin)) {
          sendJson(response, 403, { error: "Request origin was not accepted." });
          return;
        }
        response.writeHead(204);
        response.end();
        return;
      }
      await handleApi(request, response, url);
    } else {
      await serveStatic(url.pathname, response);
    }
  } catch (error) {
    if (!response.headersSent) {
      sendJson(response, error.status || 500, {
        error: error.status ? error.message : "The server could not complete that request."
      });
    } else {
      response.destroy();
    }
    if (!error.status) console.error("Request failed:", error);
  }
});

export { database, server };

// Close the database cleanly when the server is stopped with Ctrl+C.
function shutdown() {
  server.close(() => {
    database.close();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

// Start listening only when run directly, so the tests can import this file safely.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  server.listen(PORT, HOST, () => {
    console.log(`CodeUp is running at http://${HOST}:${PORT}`);
    console.log(`SQLite database: ${DB_PATH}`);
  });
}
