/*
  state.js: the app's memory.

  It loads and saves progress, works out levels and rewards, and tells the other
  files when something changes. Signed-in learners are saved on the server.
  Guests are saved in this browser with localStorage.
*/
import { lessonCatalog } from "./curriculum-data.js";
import { STARTING_BUILDINGS, DEFENSE_STARTING_BUILDINGS, BUILDING_OPTIONS, DEFENSE_BUILDING_OPTIONS, MAX_LEVEL } from "./town-art.js";
import { setSound } from "./ui.js";

// VS Code's Live Server uses port 5500, while the CodeUp server listens on port 5000.
// Everywhere else, the page and the server share one address.
const API_BASE_URL = window.location.port === "5500" ? `${window.location.protocol}//${window.location.hostname}:5000` : "";
const GUEST_STATE_KEY = "codeup-guest-state";
const GUEST_SNIPPETS_KEY = "codeup-guest-snippets";
const GUEST_PROFILE_KEY = "codeup-guest-profile";
export const XP_PER_LEVEL = 500;
export const LANGUAGES = Object.keys(lessonCatalog);
const LEVEL_NAMES = ["New Neighbor", "Curious Coder", "Loop Rider", "Function Fixer", "Bug Hunter", "Data Explorer", "Town Architect", "Code Mayor"];

// What a new player starts with. Saved progress is laid over the top of this.
const DEFAULT_STATE = {
  xp: 0, currency: 0, streak: 0, bestStreak: 0, progress: {}, mode: "Peaceful Builder",
  projectCompletions: {}, challengeCompletions: {},
  review: { count: 0, lastDate: "", missed: {} },
  settings: { theme: "light", audio: true, notifications: true, reducedMotion: false },
  townsByMode: { peaceful: STARTING_BUILDINGS, defense: DEFENSE_STARTING_BUILDINGS }
};

// The one shared copy of everything. user stays null for guests.
// hasAccounts turns false when no server answers, for example on GitHub Pages.
export const app = { user: null, guest: false, hasAccounts: true, state: structuredClone(DEFAULT_STATE), waitingRequests: 0 };

const readLocal = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; } catch { return fallback; } };
const writeLocal = (key, value) => localStorage.setItem(key, JSON.stringify(value));
export const guestProfile = () => ({ name: "Learner", username: "guest", goal: "JavaScript", ...readLocal(GUEST_PROFILE_KEY, {}) });
export const profile = () => app.user || guestProfile();

/* ==================== Talking to the server ==================== */

// Gives guests the same answers that the server would, using this browser.
function guestRequest(path, method, body) {
  if (path === "/api/state") {
    if (method === "PUT") { writeLocal(GUEST_STATE_KEY, body.state); return { success: true }; }
    return { state: readLocal(GUEST_STATE_KEY, {}) };
  }
  if (path === "/api/profile") {
    writeLocal(GUEST_PROFILE_KEY, body);
    return { user: null };
  }
  if (path.startsWith("/api/sandbox/snippets")) {
    const snippets = readLocal(GUEST_SNIPPETS_KEY, []);
    const id = decodeURIComponent(path.split("/")[4] || "");
    if (method === "GET") return { snippets };
    if (method === "POST") {
      const snippet = { ...body, id: `guest-${Date.now()}` };
      writeLocal(GUEST_SNIPPETS_KEY, [snippet, ...snippets]);
      return { snippet };
    }
    writeLocal(GUEST_SNIPPETS_KEY, method === "DELETE" ? snippets.filter(item => item.id !== id) : snippets.map(item => (item.id === id ? { ...item, ...body } : item)));
    return { success: true };
  }
  throw new Error("Create a free account to use this feature.");
}

export async function api(path, method = "GET", body = undefined) {
  if (app.guest && !path.startsWith("/api/auth/")) return guestRequest(path, method, body);
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    credentials: API_BASE_URL ? "include" : "same-origin", // Send the sign-in cookie.
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined
  });
  // A web page instead of JSON means that no server answered.
  if (!(response.headers.get("content-type") || "").includes("application/json")) throw new Error("The CodeUp server could not be reached. Please try again in a moment.");
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Something went wrong. Please try again.");
  return result;
}

/* ==================== Loading and saving ==================== */

// Turns a date into text such as "2026-12-23", using the visitor's own time zone.
export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export const daysAgo = days => { const date = new Date(); date.setDate(date.getDate() - days); return date; };
const plainObject = value => (value && typeof value === "object" && !Array.isArray(value) ? value : {});

// Fills in anything that is missing, so older saved progress keeps working.
function repair(saved) {
  const state = { ...structuredClone(DEFAULT_STATE), ...plainObject(saved) };
  const towns = plainObject(saved?.townsByMode);
  state.progress = plainObject(state.progress);
  state.projectCompletions = plainObject(state.projectCompletions);
  state.challengeCompletions = plainObject(state.challengeCompletions);
  state.settings = { ...DEFAULT_STATE.settings, theme: document.documentElement.classList.contains("theme-dark") ? "dark" : "light", ...plainObject(saved?.settings) };
  state.review = { ...DEFAULT_STATE.review, ...plainObject(saved?.review) };
  state.review.missed = plainObject(state.review.missed);
  state.townsByMode = {
    peaceful: Array.isArray(towns.peaceful) ? towns.peaceful : Array.isArray(saved?.townBuildings) ? saved.townBuildings : structuredClone(STARTING_BUILDINGS),
    defense: Array.isArray(towns.defense) ? towns.defense : structuredClone(DEFENSE_STARTING_BUILDINGS)
  };
  state.mode = state.mode === "Tower Defense" ? "Tower Defense" : "Peaceful Builder";
  return state;
}

const listeners = new Set();
export const onStateChange = listener => listeners.add(listener);
const announce = () => listeners.forEach(listener => listener(app.state));

/*
  Changes the saved progress safely. "change" edits a copy, and the copy is used
  only if saving works. That way the page never shows a reward that was lost.
*/
let queue = Promise.resolve();
export function updateState(change) {
  const job = queue.then(async () => {
    const next = structuredClone(app.state);
    const result = change(next);
    await api("/api/state", "PUT", { state: next });
    app.state = next;
    applySettings();
    announce();
    return result;
  });
  queue = job.catch(() => {}); // One failed save must not block the next one.
  return job;
}

export async function loadState() {
  app.state = repair((await api("/api/state")).state);
  // Learning streak: visiting on the next day adds one, and missing a day starts again.
  const today = dateKey();
  const last = app.state.lastActiveDate || "";
  if (last !== today) {
    try {
      await updateState(state => {
        state.streak = last === dateKey(daysAgo(1)) ? (Number(state.streak) || 0) + 1 : 1;
        state.bestStreak = Math.max(Number(state.bestStreak) || 0, state.streak);
        state.lastActiveDate = today;
        state.activityDates = [...new Set([...(Array.isArray(state.activityDates) ? state.activityDates : []), today])].slice(-30);
      });
    } catch (error) { console.warn("Daily activity could not be saved:", error.message); }
  }
  applySettings();
  announce();
}

// Applies the theme, motion, and sound choices to the page.
export function applySettings() {
  const { theme, reducedMotion, audio } = app.state.settings;
  document.documentElement.classList.toggle("theme-dark", theme === "dark");
  document.documentElement.classList.toggle("reduce-motion", Boolean(reducedMotion));
  setSound(audio !== false);
  try { localStorage.setItem("codeup-theme", theme); } catch { /* The theme still works for this visit. */ }
}

/* ==================== Facts worked out from the progress ==================== */

export const lessonsDone = language => Math.min(Math.max(0, Number(app.state.progress[language]) || 0), lessonCatalog[language].lessons.length);
export const totalLessonsDone = () => LANGUAGES.reduce((total, language) => total + lessonsDone(language), 0);
export const projectsDone = () => Object.values(app.state.projectCompletions).filter(Boolean).length;
export const GAME_IDS = ["predict", "bug", "logic", "sequence"];
export const gamesDone = () => GAME_IDS.filter(id => app.state.challengeCompletions[id]).length;
export const townLevel = () => Math.floor(totalLessonsDone() / 3) + 1;

export function levelInfo(xp = Number(app.state.xp) || 0) {
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  return { level, inLevel: xp % XP_PER_LEVEL, name: LEVEL_NAMES[Math.min(level, LEVEL_NAMES.length) - 1] };
}

// The path to suggest next: the learner's goal first, then any path with lessons left.
export function nextLesson() {
  const order = [profile().goal, ...LANGUAGES].filter(language => lessonCatalog[language]);
  const language = order.find(item => lessonsDone(item) < lessonCatalog[item].lessons.length);
  return language ? { language, index: lessonsDone(language), lesson: lessonCatalog[language].lessons[lessonsDone(language)] } : null;
}

// Keeps only buildings that the game knows, in case the saved data is damaged.
export function townBuildings(mode = app.state.mode) {
  const known = new Map([...STARTING_BUILDINGS, ...BUILDING_OPTIONS, ...DEFENSE_STARTING_BUILDINGS, ...DEFENSE_BUILDING_OPTIONS].map(item => [item.type, item]));
  const defense = mode === "Tower Defense";
  const buildings = app.state.townsByMode[defense ? "defense" : "peaceful"]
    .filter(item => item && known.has(item.type))
    .map(item => ({ type: item.type, name: known.get(item.type).name, level: Number.isInteger(item.level) && item.level > 0 ? Math.min(item.level, MAX_LEVEL) : 1 }));
  return buildings.length ? buildings : structuredClone(defense ? DEFENSE_STARTING_BUILDINGS : STARTING_BUILDINGS);
}

/* ==================== Rewards ==================== */

// Awards are calculated inside the save queue. This matters when a learner
// clicks twice quickly: the second save sees the first completion and cannot
// accidentally award the same XP and coins again.
async function earnOnce(xp, coins, change) {
  return updateState(state => {
    if (!change(state)) return null;
    const before = levelInfo(Number(state.xp) || 0).level;
    state.xp = (Number(state.xp) || 0) + xp;
    state.currency = (Number(state.currency) || 0) + coins;
    const after = levelInfo(state.xp);
    return { xp, coins, levelUp: after.level > before ? after : null };
  });
}

// Adds XP and coins together with the change that earned them, in a single save.
export async function earn(xp, coins, change = () => {}) {
  return earnOnce(xp, coins, state => { change(state); return true; });
}

// Lessons are completed in order. The order check and reward happen in the
// same queued save, so two rapid clicks in the same app session cannot claim the same lesson reward.
export async function completeLesson(language, index) {
  if (!lessonCatalog[language] || !Number.isInteger(index) || index < 0 || index >= lessonCatalog[language].lessons.length) {
    throw new Error("That lesson does not exist.");
  }
  return earnOnce(100, 25, state => {
    const done = Math.min(Math.max(0, Number(state.progress[language]) || 0), lessonCatalog[language].lessons.length);
    if (index < done) return false;
    if (index > done) throw new Error("Complete lessons in order to unlock the next one.");
    state.progress[language] = done + 1;
    return true;
  });
}

export async function completeProject(language) {
  if (!lessonCatalog[language]) throw new Error("That project does not exist.");
  return earnOnce(50, 10, state => {
    if (state.projectCompletions[language]) return false;
    state.projectCompletions[language] = true;
    return true;
  });
}

export async function completeGame(id, xp = 25, coins = 5) {
  if (![...GAME_IDS, "defense"].includes(id)) throw new Error("That coding challenge does not exist.");
  if (!Number.isFinite(xp) || xp < 0 || !Number.isFinite(coins) || coins < 0) throw new Error("That reward is not valid.");
  return earnOnce(xp, coins, state => {
    if (state.challengeCompletions[id]) return false;
    state.challengeCompletions[id] = true;
    return true;
  });
}

/* ==================== Daily review ==================== */

export const reviewedToday = () => app.state.review.lastDate === dateKey();

/*
  Picks five questions from finished lessons. Questions that were missed before
  come first, because practicing what you forget is what makes it stick.
*/
export function reviewQuestions(limit = 5) {
  const pool = LANGUAGES.flatMap(language => lessonCatalog[language].lessons.slice(0, lessonsDone(language)).map((lesson, index) => {
    const id = `${language}:${index}`;
    return { ...lesson, id, language, order: Math.random() + (Number(app.state.review.missed[id]) || 0) };
  }));
  return pool.sort((a, b) => b.order - a.order).slice(0, limit);
}
export async function finishReview(answers) {
  return earnOnce(20, 5, state => {
    const firstToday = state.review.lastDate !== dateKey();
    for (const { id, correct } of answers) {
      const missed = (Number(state.review.missed[id]) || 0) + (correct ? -1 : 1);
      if (missed > 0) state.review.missed[id] = Math.min(missed, 3);
      else delete state.review.missed[id];
    }
    if (firstToday) {
      state.review.count = (Number(state.review.count) || 0) + 1;
      state.review.lastDate = dateKey();
      return true;
    }
    return false;
  });
}

// Remembers a lesson question that was missed, so that it returns in a review.
export function rememberMiss(language, index) {
  if (index < lessonsDone(language)) return Promise.resolve();
  return updateState(state => { state.review.missed[`${language}:${index}`] = 1; }).catch(() => {});
}
