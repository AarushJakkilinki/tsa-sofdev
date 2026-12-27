/*
  http.js: small helpers for reading requests and sending replies.
*/

// An error that is safe to show to the visitor, with an HTTP status code:
// 400 bad input, 401 not signed in, 404 not found, 409 conflict, 429 too many.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store"); // Never cache private account data.
  res.end(JSON.stringify(data));
}

const MAX_BODY_BYTES = 300_000;

// Reads the JSON that the page sent and returns it as an object.
export async function readJson(req) {
  let body;
  try {
    if (req.body !== undefined) {
      body = req.body; // Vercel has already read and parsed it for us.
      if (typeof body === "string") body = JSON.parse(body);
    } else {
      // Otherwise the body arrives in chunks, so we join them up.
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) throw new HttpError(413, "That is too much data to save.");
        chunks.push(chunk);
      }
      body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    }
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, "The request was not valid JSON.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "The request was not valid.");
  }
  return body;
}
