/*
  accounts.js: sign up, sign in, sign out, edit the profile, save progress.

  Every function here receives one object:
    req, res  the raw request and reply
    user      the signed-in user (null for guests)
    body      the JSON sent by the page
  Whatever it returns is sent back to the page as JSON.
*/
import { randomUUID } from "node:crypto";
import { readAccounts, readPlayer, updateAccounts, updatePlayer } from "./storage.js";
import { HttpError } from "./http.js";
import {
  checkPassword, createSession, endSession, hashPassword, limitAttempts, sendSession, visitorAddress
} from "./security.js";

export const LANGUAGES = ["JavaScript", "HTML & CSS", "Python", "SQL", "Code Reading"];

// Only these fields go to the browser. The password hash and email stay here.
const publicUser = user => ({ id: user.id, name: user.name, username: user.username, goal: user.goal });

// "Sam" and "sam" count as the same username.
export const sameName = (a, b) => a.toLowerCase() === b.toLowerCase();

/*
  The page checks the form too, but anyone can skip the page and call the
  server directly, so the server must always check for itself.
*/
function checkProfile(body) {
  const name = String(body.name ?? "").trim();
  const username = String(body.username ?? "").trim();
  if (!name || name.length > 24) throw new HttpError(400, "Display name must be 1 to 24 characters.");
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
    throw new HttpError(400, "Username must be 3 to 20 letters, numbers or underscores.");
  }
  if (!LANGUAGES.includes(body.goal)) throw new HttpError(400, "Please choose what you want to learn.");
  return { name, username, goal: body.goal };
}

// POST /api/auth/register
export async function register({ req, res, body }) {
  // Step 1: check everything that was typed in.
  const profile = checkProfile(body);
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, "Please enter a valid email address.");
  }
  if (password.length < 10 || password.length > 128) {
    throw new HttpError(400, "Password must be 10 to 128 characters.");
  }
  // Step 2: stop one visitor from creating endless accounts.
  limitAttempts(`register:${visitorAddress(req)}`, 20);
  // Step 3: save the account with a scrambled password, already signed in.
  const user = { id: randomUUID(), ...profile, email, passwordHash: await hashPassword(password), sessions: [] };
  const token = createSession(user);
  await updateAccounts(({ users }) => {
    if (users.some(item => sameName(item.username, user.username))) {
      throw new HttpError(409, "That username is already taken.");
    }
    if (users.some(item => item.email === email)) {
      throw new HttpError(409, "An account with that email already exists. Try signing in.");
    }
    users.push(user);
  });
  // Step 4: give the browser its cookie.
  sendSession(res, token);
  return { user: publicUser(user) };
}

// POST /api/auth/login
export async function login({ req, res, body }) {
  const email = String(body.email ?? "").trim().toLowerCase().slice(0, 254);
  const password = String(body.password ?? "").slice(0, 128);
  limitAttempts(`login-ip:${visitorAddress(req)}`, 60);
  limitAttempts(`login:${email}`, 10);
  const user = (await readAccounts()).users.find(item => item.email === email);
  // One message for both mistakes, so we never reveal which emails exist.
  if (!(await checkPassword(password, user?.passwordHash))) {
    throw new HttpError(401, "That email or password is not right.");
  }
  const token = await updateAccounts(({ users }) => createSession(users.find(item => item.id === user.id)));
  sendSession(res, token);
  return { user: publicUser(user) };
}

// POST /api/auth/logout
export async function logout({ req, res, user }) {
  await endSession(req, res, user);
  return { success: true };
}

// GET /api/auth/me. A null user tells the page to use guest mode.
export async function me({ user }) {
  return { user: user ? publicUser(user) : null };
}

// PUT /api/profile
export async function updateProfile({ user, body }) {
  const profile = checkProfile(body);
  return updateAccounts(({ users }) => {
    if (users.some(item => item.id !== user.id && sameName(item.username, profile.username))) {
      throw new HttpError(409, "That username is already taken.");
    }
    return { user: publicUser(Object.assign(users.find(item => item.id === user.id), profile)) };
  });
}

// GET /api/state returns XP, coins, streak, lessons and town.
export async function getState({ user }) {
  return { state: (await readPlayer(user.id)).state };
}

// PUT /api/state
export async function saveState({ user, body }) {
  const { state } = body;
  if (!state || typeof state !== "object" || Array.isArray(state)) {
    throw new HttpError(400, "Progress was not in the expected format.");
  }
  if (JSON.stringify(state).length > 200_000) throw new HttpError(413, "That is too much progress data to save.");
  await updatePlayer(user.id, player => { player.state = state; });
  return { success: true };
}
