/*
  index.js: the front door of the CodeUp server.

  Every address starting with /api/ arrives here (vercel.json arranges that).
  This file works out which function should answer, checks that the visitor is
  allowed, runs the function, and sends the result back as JSON.
*/
import * as accounts from "./_lib/accounts.js";
import * as friends from "./_lib/friends.js";
import * as snippets from "./_lib/snippets.js";
import { HttpError, readJson, sendJson } from "./_lib/http.js";
import { getUser } from "./_lib/security.js";
import { storageIsReady } from "./_lib/storage.js";

/*
  The route table: [method, address, function, who may use it].
  ":id" stands for any id, for example friends/3f2a...
*/
const ROUTES = [
  ["POST",   "auth/register",               accounts.register,        "anyone"],
  ["POST",   "auth/login",                  accounts.login,           "anyone"],
  ["POST",   "auth/logout",                 accounts.logout,          "anyone"],
  ["GET",    "auth/me",                     accounts.me,              "anyone"],
  ["PUT",    "profile",                     accounts.updateProfile,   "signed-in"],
  ["GET",    "state",                       accounts.getState,        "signed-in"],
  ["PUT",    "state",                       accounts.saveState,       "signed-in"],
  ["GET",    "friends",                     friends.listFriends,      "signed-in"],
  ["DELETE", "friends/:id",                 friends.removeFriend,     "signed-in"],
  ["POST",   "friend-requests",             friends.sendRequest,      "signed-in"],
  ["POST",   "friend-requests/:id/respond", friends.respondToRequest, "signed-in"],
  ["GET",    "sandbox/snippets",            snippets.listSnippets,    "signed-in"],
  ["POST",   "sandbox/snippets",            snippets.createSnippet,   "signed-in"],
  ["PUT",    "sandbox/snippets/:id",        snippets.updateSnippet,   "signed-in"],
  ["DELETE", "sandbox/snippets/:id",        snippets.deleteSnippet,   "signed-in"]
];

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Compares an address with a pattern. Returns null when they do not match.
function matchRoute(pattern, path) {
  const wanted = pattern.split("/");
  const actual = path.split("/");
  if (wanted.length !== actual.length) return null;
  let id = null;
  for (let i = 0; i < wanted.length; i += 1) {
    if (wanted[i] === ":id" && UUID.test(actual[i])) id = actual[i];
    else if (wanted[i] !== actual[i]) return null;
  }
  return { id };
}

export default async function handler(req, res) {
  try {
    // Step 1: find the address. vercel.json passes it along as ?route=...
    const url = new URL(req.url, "http://localhost");
    const path = (url.searchParams.get("route") ?? url.pathname.replace(/^\/api\//, "")).replace(/\/+$/, "");

    // Step 2: find the matching row in the route table.
    let action = null, access = null, id = null;
    for (const [method, pattern, routeAction, routeAccess] of ROUTES) {
      const match = method === req.method && matchRoute(pattern, path);
      if (match) { action = routeAction; access = routeAccess; id = match.id; break; }
    }
    if (!action) throw new HttpError(404, "That CodeUp address does not exist.");

    // Step 3: without the online storage, nothing can be saved.
    if (!storageIsReady()) {
      throw new HttpError(503, "Accounts are not set up yet. The site owner needs to connect Vercel Blob storage.");
    }

    // Step 4: changes must be sent as JSON. Forms on other websites cannot do
    // that, so this helps stop them from acting as our users.
    if (req.method !== "GET" && !(req.headers["content-type"] || "").startsWith("application/json")) {
      throw new HttpError(415, "Requests must be sent as JSON.");
    }

    // Step 5: see who is asking, and turn guests away from private addresses.
    const user = await getUser(req);
    if (access === "signed-in" && !user) throw new HttpError(401, "Please sign in first.");

    // Step 6: read the data. Logging out and deleting do not send any.
    const needsBody = req.method === "PUT" || (req.method === "POST" && path !== "auth/logout");
    const body = needsBody ? await readJson(req) : {};

    // Step 7: do the work and send the answer.
    sendJson(res, 200, await action({ req, res, user, body, id }));
  } catch (error) {
    if (error instanceof HttpError) return sendJson(res, error.status, { error: error.message });
    // Unexpected problem: keep the details in the log, not on the page.
    console.error(error);
    sendJson(res, 500, { error: "Something went wrong on the CodeUp server. Please try again." });
  }
}
