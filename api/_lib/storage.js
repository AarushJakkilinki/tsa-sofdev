/*
  storage.js: saves everything in Vercel Blob, a private online file store.

  WHY? Vercel starts a fresh copy of our code whenever it likes, so anything kept
  in a variable disappears. These private files remember it permanently:

    accounts.json      every account and friendship
    players/<id>.json  one person's progress and saved code
*/
import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { HttpError } from "./http.js";

export const storageIsReady = () => Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);

// Reads one file. "useCache: false" always fetches the newest version.
// The etag is a version stamp that changes whenever the file changes.
async function readFile(path, emptyFile) {
  const file = await get(path, { access: "private", useCache: false });
  if (!file || file.statusCode !== 200) return { data: emptyFile(), etag: null };
  // Vercel compresses bigger files and marks their stamp with "W/". It only
  // accepts the plain stamp when saving, so the mark has to come off.
  const etag = file.blob.etag.replace(/^W\//, "");
  return { data: await new Response(file.stream).json(), etag };
}

/*
  Changes one file safely. Two people may save at the same moment, so we:
    1. read the newest version
    2. let `change` edit it
    3. save it only if nobody else has saved since step 1, or else start again
*/
async function updateFile(path, emptyFile, change) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const { data, etag } = await readFile(path, emptyFile);
    const result = change(data);
    try {
      await put(path, JSON.stringify(data), {
        access: "private",
        contentType: "application/json",
        ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false })
      });
      return result;
    } catch (error) {
      const someoneElseSaved = error instanceof BlobPreconditionFailedError || /already exists/i.test(error.message);
      if (!someoneElseSaved) throw error;
      // Wait a short random time so that both do not collide again.
      await new Promise(resolve => setTimeout(resolve, 40 + Math.random() * 160 * (attempt + 1)));
    }
  }
  throw new HttpError(503, "CodeUp is busy right now. Please try again in a moment.");
}

const emptyAccounts = () => ({ users: [], friendships: [] });
const emptyPlayer = () => ({ state: {}, snippets: [] });

export const readAccounts = async () => (await readFile("accounts.json", emptyAccounts)).data;
export const updateAccounts = change => updateFile("accounts.json", emptyAccounts, change);
export const readPlayer = async id => (await readFile(`players/${id}.json`, emptyPlayer)).data;
export const updatePlayer = (id, change) => updateFile(`players/${id}.json`, emptyPlayer, change);
