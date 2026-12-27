/*
  snippets.js: private code saved from the Code Playground.
  Each person's code is in their own file, so nobody can reach another's.
*/
import { randomUUID } from "node:crypto";
import { readPlayer, updatePlayer } from "./storage.js";
import { HttpError } from "./http.js";
import { LANGUAGES } from "./accounts.js";

const MAX_SNIPPETS = 50;

function checkSnippet(body) {
  const title = String(body.title ?? "").trim();
  const code = String(body.code ?? "");
  if (!title || title.length > 48) throw new HttpError(400, "Snippet name must be 1 to 48 characters.");
  if (code.length > 20_000) throw new HttpError(400, "Snippets can be up to 20,000 characters.");
  if (!LANGUAGES.includes(body.language)) throw new HttpError(400, "Unknown language.");
  return { title, language: body.language, code };
}

// Finds a snippet's position in the list, or explains that it is gone.
function findPosition(snippets, id) {
  const position = snippets.findIndex(item => item.id === id);
  if (position < 0) throw new HttpError(404, "That snippet no longer exists.");
  return position;
}

// GET /api/sandbox/snippets
export async function listSnippets({ user }) {
  return { snippets: (await readPlayer(user.id)).snippets };
}

// POST /api/sandbox/snippets. The newest goes first.
export async function createSnippet({ user, body }) {
  const snippet = { id: randomUUID(), ...checkSnippet(body) };
  await updatePlayer(user.id, ({ snippets }) => {
    if (snippets.length >= MAX_SNIPPETS) throw new HttpError(409, "You have 50 snippets. Delete one to save another.");
    snippets.unshift(snippet);
  });
  return { snippet };
}

// PUT /api/sandbox/snippets/:id
export async function updateSnippet({ user, body, id }) {
  const changes = checkSnippet(body);
  await updatePlayer(user.id, ({ snippets }) => { Object.assign(snippets[findPosition(snippets, id)], changes); });
  return { success: true };
}

// DELETE /api/sandbox/snippets/:id
export async function deleteSnippet({ user, id }) {
  await updatePlayer(user.id, ({ snippets }) => { snippets.splice(findPosition(snippets, id), 1); });
  return { success: true };
}
