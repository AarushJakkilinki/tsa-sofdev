import { lessonCatalog } from "./curriculum-data.js";

/*
  CodeUp front-end state
  Accounts, friends, and game state are loaded from the local CodeUp API.
*/
const STARTING_BUILDINGS = [
  { type: "town-hall", name: "Town Hall", level: 1 },
  { type: "cottage", name: "Coder Cottage", level: 1 }
];
const DEFENSE_STARTING_BUILDINGS = [
  { type: "defense-core", name: "Village Keep", level: 1 },
  { type: "archer-tower", name: "Archer Tower", level: 1 }
];
const BUILDING_OPTIONS = [
  { type: "library", name: "Code Library", description: "A cozy place for new ideas.", cost: 20 },
  { type: "workshop", name: "Maker Workshop", description: "A home for your next big project.", cost: 35 },
  { type: "garden", name: "Pixel Garden", description: "A little color for the neighborhood.", cost: 15 }
];
const DEFENSE_BUILDING_OPTIONS = [
  { type: "archer-tower", name: "Archer Tower", description: "Protect the village from incoming waves.", cost: 20 },
  { type: "cannon-tower", name: "Cannon Tower", description: "A sturdy tower for stronger monsters.", cost: 35 },
  { type: "stone-wall", name: "Stone Wall", description: "Slow down monsters on their route.", cost: 15 }
];

const navItems = document.querySelectorAll(".nav-item[data-page]");
const dashboard = document.getElementById("dashboard");
const placeholderPage = document.getElementById("placeholderPage");
const dynamicPageContent = document.getElementById("dynamicPageContent");
const pageTitle = document.getElementById("pageTitle");
const toast = document.getElementById("toast");
const accountOverlay = document.getElementById("accountOverlay");
const accountForm = document.getElementById("accountForm");
const accountError = document.getElementById("accountError");
const authModeToggle = document.getElementById("authModeToggle");
const API_BASE_URL = window.location.port === "5500"
  ? `${window.location.protocol}//${window.location.hostname}:5000`
  : "";
const DEFAULT_STATE = {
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
    peaceful: STARTING_BUILDINGS.slice(),
    defense: DEFENSE_STARTING_BUILDINGS.slice()
  },
  townBuildings: STARTING_BUILDINGS.slice()
};
let currentUser = null;
let guestMode = false;
let currentState = { ...DEFAULT_STATE };
let authMode = "register";
const sandboxDrafts = {};
const sandboxTemplates = {
  JavaScript: 'console.log("Hello, world!");',
  "HTML & CSS": '<h1>Hello, world!</h1>\n<style>\n  h1 { color: rebeccapurple; }\n</style>',
  Python: 'print("Hello, world!")',
  SQL: "SELECT name\nFROM students;",
  "Code Reading": "let score = 2;\nscore += 3;\nconsole.log(score);"
};

/*
  Sends same-origin JSON requests to the backend and reports API errors explicitly.
*/
async function apiRequest(path, options = {}) {
  if (guestMode && path === "/api/state") {
    if ((options.method || "GET").toUpperCase() === "PUT") {
      try { localStorage.setItem("codeup-guest-state", JSON.stringify(JSON.parse(options.body).state)); }
      catch (error) { console.warn("Guest progress could not be saved locally:", error); }
      return { success: true };
    }
    try {
      return { state: JSON.parse(localStorage.getItem("codeup-guest-state") || "null") || { ...DEFAULT_STATE } };
    } catch {
      return { state: { ...DEFAULT_STATE } };
    }
  }
  if (guestMode && path.startsWith("/api/sandbox/snippets")) {
    let snippets = [];
    try { snippets = JSON.parse(localStorage.getItem("codeup-guest-snippets") || "[]"); } catch { snippets = []; }
    const method = (options.method || "GET").toUpperCase();
    if (method === "GET") return { snippets };
    if (method === "POST") {
      const draft = JSON.parse(options.body || "{}");
      const saved = { ...draft, id: `guest-${Date.now()}` };
      snippets.push(saved);
      localStorage.setItem("codeup-guest-snippets", JSON.stringify(snippets));
      return { snippet: saved };
    }
    const snippetId = decodeURIComponent(path.split("/").pop());
    if (method === "PUT") {
      const updated = JSON.parse(options.body || "{}");
      snippets = snippets.map(item => item.id === snippetId ? { ...item, ...updated, id: snippetId } : item);
      localStorage.setItem("codeup-guest-snippets", JSON.stringify(snippets));
      return { success: true };
    }
    if (method === "DELETE") {
      localStorage.setItem("codeup-guest-snippets", JSON.stringify(snippets.filter(item => item.id !== snippetId)));
      return { success: true };
    }
  }
  if (guestMode && path === "/api/profile") {
    const profile = JSON.parse(options.body || "{}");
    return { user: { name: profile.name || "Guest Learner", username: profile.username || "guest", goal: profile.goal || "JavaScript" } };
  }
  if (guestMode && path === "/api/auth/logout") return { success: true };
  if (guestMode) {
    throw new Error("This feature requires an account and the CodeUp server. You can still explore lessons, projects, and browser-based coding activities as a guest.");
  }
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: API_BASE_URL ? "include" : "same-origin",
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  if (!(response.headers.get("content-type") || "").includes("application/json")) {
    throw new Error("The CodeUp API returned an unexpected response. Start the server with `npm start` and open http://127.0.0.1:5000.");
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "The request could not be completed.");
  return result;
}

/*
  Persists the player's current lesson, town, and reward state on the server.
*/
async function saveState() {
  await apiRequest("/api/state", {
    method: "PUT",
    body: JSON.stringify({ state: currentState })
  });
}

/*
  Completes the first demonstrated lesson once and persists its XP and coin rewards.
*/
async function completeIntroLesson(language, lessonIndex = 0) {
  const completed = Math.max(0, Number(currentState.progress[language]) || 0);
  if (lessonIndex < completed) return;
  if (lessonIndex !== completed) throw new Error("Complete lessons in order to unlock the next one.");

  const previousState = currentState;
  currentState = {
    ...currentState,
    progress: { ...currentState.progress, [language]: completed + 1 },
    xp: (Number(currentState.xp) || 0) + 100,
    currency: (Number(currentState.currency) || 0) + 25
  };
  try {
    await saveState();
  } catch (error) {
    currentState = previousState;
    updateProgressDisplay();
    throw new Error(`Your answer was correct, but progress could not be saved: ${error.message}`);
  }

  updateProgressDisplay();
  renderLearnPage(language);
  showToast("Milestone complete! You earned 100 XP and 25 coins.");
}

/*
  Loads this account's saved state, falling back only to a new player's initial values.
*/
async function loadState() {
  const result = await apiRequest("/api/state");
  currentState = {
    ...DEFAULT_STATE,
    ...result.state,
    progress: result.state.progress && typeof result.state.progress === "object" && !Array.isArray(result.state.progress)
      ? result.state.progress
      : {},
    settings: { ...DEFAULT_STATE.settings, ...(result.state.settings || {}) },
    townsByMode: {
      peaceful: Array.isArray(result.state.townsByMode && result.state.townsByMode.peaceful)
        ? result.state.townsByMode.peaceful
        : (Array.isArray(result.state.townBuildings) ? result.state.townBuildings : STARTING_BUILDINGS.slice()),
      defense: Array.isArray(result.state.townsByMode && result.state.townsByMode.defense)
        ? result.state.townsByMode.defense
        : DEFENSE_STARTING_BUILDINGS.slice()
    },
    mode: result.state.mode === "Tower Defense" ? "Tower Defense" : "Peaceful Builder"
  };
  const today = localDateKey();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = localDateKey(yesterdayDate);
  const lastActive = result.state.lastActiveDate || "";
  if (lastActive !== today) {
    const previousState = currentState;
    const nextStreak = lastActive === yesterday ? (Number(currentState.streak) || 0) + 1 : 1;
    currentState = {
      ...currentState,
      streak: nextStreak,
      bestStreak: Math.max(Number(currentState.bestStreak) || 0, nextStreak),
      lastActiveDate: today,
      activityDates: [...new Set([...(Array.isArray(currentState.activityDates) ? currentState.activityDates : []), today])].slice(-30)
    };
    try { await saveState(); }
    catch (error) {
      currentState = previousState;
      console.warn("Daily activity could not be saved:", error.message);
    }
  }
  applyPreferences();
  updateProgressDisplay();
}

/*
  Updates dashboard counters from server-saved state.
*/
function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function updateProgressDisplay() {
  const xp = Number(currentState.xp) || 0;
  const currency = Number(currentState.currency) || 0;
  const streak = Number(currentState.streak) || 0;
  const level = Math.floor(xp / 2000) + 1;
  const xpInLevel = xp % 2000;
  const heroLanguage = currentUser && languagePaths[currentUser.goal] ? currentUser.goal : "JavaScript";
  const heroPath = languagePaths[heroLanguage];
  const heroCompleted = Math.min(Number(currentState.progress[heroLanguage]) || 0, heroPath.lessons);
  const heroPercent = Math.round(heroCompleted / heroPath.lessons * 100);

  document.getElementById("currencyAmount").textContent = currency.toLocaleString();
  document.getElementById("levelNumber").textContent = String(level);
  document.getElementById("xpText").textContent = `${xpInLevel.toLocaleString()} / 2,000 XP`;
  document.getElementById("xpRemaining").textContent = `${(2000 - xpInLevel).toLocaleString()} to go`;
  document.getElementById("xpBar").style.width = `${xpInLevel / 20}%`;
  document.querySelector(".level-ring").style.background =
    `conic-gradient(var(--purple) 0 ${xpInLevel / 20}%, #eceaf6 ${xpInLevel / 20}%)`;
  document.getElementById("sidebarLevel").textContent = `Level ${level}`;
  document.getElementById("streakCount").textContent = `${streak} day${streak === 1 ? "" : "s"}`;
  document.getElementById("streakBest").textContent = `Personal best: ${Number(currentState.bestStreak) || streak}`;
  const activeDates = new Set(Array.isArray(currentState.activityDates) ? currentState.activityDates : []);
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 6);
  document.querySelectorAll(".week-row .day").forEach((day, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    const key = localDateKey(date);
    day.classList.toggle("is-active", activeDates.has(key));
    day.title = key;
    day.querySelector("b").textContent = activeDates.has(key) ? "✓" : "·";
    day.querySelector("span").textContent = date.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 1);
  });
  const totalLessonsCompleted = Object.values(currentState.progress || {}).reduce((total, count) => total + Math.max(0, Number(count) || 0), 0);
  const completedProjects = Object.values(currentState.projectCompletions || {}).filter(Boolean).length;
  const completedChallenges = Object.values(currentState.challengeCompletions || {}).filter(Boolean).length;
  const badgeLabels = [
    totalLessonsCompleted ? `${totalLessonsCompleted} lessons complete` : "Complete your first lesson",
    completedProjects ? `${completedProjects} project${completedProjects === 1 ? "" : "s"} complete` : "Finish a first project",
    completedChallenges ? `${completedChallenges}/4 challenges cleared` : "Clear a coding challenge"
  ];
  document.querySelectorAll(".badge-row .badge small").forEach((label, index) => {
    label.textContent = badgeLabels[index] || "Keep learning";
  });
  document.getElementById("heroLessonCount").textContent =
    heroCompleted ? "Starter lesson complete" : "Starter lesson";
  document.getElementById("heroProgressLabel").textContent = `${heroPercent}%`;
  document.getElementById("heroProgressBar").style.width = `${heroPercent}%`;
  document.getElementById("townNameLevel").textContent =
    `Oakridge · Level ${Math.floor(Object.values(currentState.progress || {}).reduce((total, count) => total + Math.max(0, Number(count) || 0), 0) / 3) + 1}`;
  document.querySelectorAll(".path-card").forEach(card => {
    const language = card.querySelector(".round-arrow").dataset.language;
    const path = languagePaths[language];
    if (!path) return;
    const completed = Math.min(Number(currentState.progress[language]) || 0, path.lessons);
    const percent = Math.round(completed / path.lessons * 100);
    card.querySelector(".mini-progress span").style.width = `${percent}%`;
    card.querySelector(".path-info small").textContent = `${percent}% complete`;
  });
}

/*
  Applies account-wide appearance and accessibility preferences from saved state.
*/
function applyPreferences() {
  const settings = currentState.settings || DEFAULT_STATE.settings;
  document.body.classList.toggle("theme-dark", settings.theme === "dark");
  document.body.classList.toggle("reduce-motion", Boolean(settings.reducedMotion));
  const notificationButton = document.getElementById("notificationButton");
  notificationButton.disabled = false;
  notificationButton.setAttribute(
    "aria-label",
    settings.notifications === false ? "Notifications are turned off" : "Notifications"
  );
  document.querySelector(".notification-dot").hidden = settings.notifications === false;
}

/*
  Displays a temporary notification and automatically hides it after 2.4 seconds.
*/
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2400);
}

/*
  Updates all personalized text and account-derived dashboard elements.
*/
function applyProfile(profile) {
  const name = profile.name;
  const initials = name.split(/\s+/).map(part => part[0]).join("").slice(0, 2).toUpperCase();

  document.getElementById("sidebarName").textContent = name;
  document.querySelector(".avatar").textContent = initials;
  document.getElementById("pageTitle").textContent = `Welcome back, ${name}!`;
  const lessonNames = {
    JavaScript: "JavaScript: Start Coding",
    Python: "Python: Your First Program",
    "HTML & CSS": "HTML & CSS: Build a Page",
    SQL: "SQL: Query Your First Table",
    "Code Reading": "Code Reading: Trace a Program"
  };
  const lessonDescriptions = {
    JavaScript: "Store a learner's name, then print a friendly greeting.",
    Python: "Use print() to show your first message.",
    "HTML & CSS": "Build a heading and give it a little style.",
    SQL: "Ask a small student table for the names it contains.",
    "Code Reading": "Trace a few lines and work out the final value."
  };
  document.querySelector(".hero-copy h2").textContent = lessonNames[profile.goal] || "Start Your First Lesson";
  document.querySelector(".hero-copy > p:not(.hero-label)").textContent =
    lessonDescriptions[profile.goal] || "Try a short, beginner-friendly coding exercise.";
}

/*
  Switches between the dashboard and custom tab views.
*/
function openPage(name) {
  placeholderPage.classList.toggle("town-view", name === "Your Town");
  navItems.forEach(item => {
    const active = item.dataset.page === name;
    item.classList.toggle("active", active);
    if (active) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });
  document.querySelectorAll(".nav-subitem").forEach(item => {
    const active = item.dataset.page === name;
    item.classList.toggle("active", active);
    if (active) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });

  document.querySelectorAll(".nav-group").forEach(group => {
    const activeChild = [...group.querySelectorAll("[data-page]")].some(item => item.dataset.page === name);
    group.classList.toggle("has-active-child", activeChild);
    group.querySelector(".nav-group-toggle")?.setAttribute("aria-expanded", String(activeChild));
    const submenu = group.querySelector(".nav-submenu");
    if (submenu) submenu.hidden = !activeChild;
  });

  if (name === "Home") {
    dashboard.hidden = false;
    placeholderPage.hidden = true;
    pageTitle.textContent = currentUser ? `Welcome back, ${currentUser.name}!` : "Welcome!";
  } else if (name === "Friends") {
    dashboard.hidden = true;
    placeholderPage.hidden = false;
    renderFriendsPage();
    pageTitle.textContent = "Friends";
  } else if (name === "Settings") {
    dashboard.hidden = true;
    placeholderPage.hidden = false;
    renderSettingsPage();
    pageTitle.textContent = "Settings";
  } else if (name === "Learn") {
    dashboard.hidden = true;
    placeholderPage.hidden = false;
    renderLearnPage(currentUser ? currentUser.goal : "JavaScript");
    pageTitle.textContent = "Learn";
  } else if (name === "Your Town") {
    dashboard.hidden = true;
    placeholderPage.hidden = false;
    renderTownPage();
    pageTitle.textContent = "Your Town";
  } else if (name === "Playground") {
    dashboard.hidden = true;
    placeholderPage.hidden = false;
    renderSandboxPage(currentUser ? currentUser.goal : "JavaScript");
    pageTitle.textContent = "Code Playground";
  } else {
    dashboard.hidden = true;
    placeholderPage.hidden = false;
    renderPlaceholderPage(name);
    pageTitle.textContent = name;
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/*
  Loads the saved town layout, or starts every new player with a Town Hall and cottage.
*/
function getTownBuildings() {
  const buildingCatalog = new Map(
    [...STARTING_BUILDINGS, ...BUILDING_OPTIONS, ...DEFENSE_STARTING_BUILDINGS, ...DEFENSE_BUILDING_OPTIONS]
      .map(building => [building.type, building])
  );
  const modeKey = currentState.mode === "Tower Defense" ? "defense" : "peaceful";
  const savedBuildings = currentState.townsByMode && Array.isArray(currentState.townsByMode[modeKey])
    ? currentState.townsByMode[modeKey]
    : (Array.isArray(currentState.townBuildings) ? currentState.townBuildings : []);
  const validBuildings = savedBuildings
    .filter(building => building && buildingCatalog.has(building.type))
    .map(building => ({
      type: building.type,
      name: buildingCatalog.get(building.type).name,
      level: Number.isInteger(building.level) && building.level > 0 ? building.level : 1
    }));
  const startingBuildings = modeKey === "defense" ? DEFENSE_STARTING_BUILDINGS : STARTING_BUILDINGS;
  return validBuildings.length ? validBuildings : startingBuildings.slice();
}

/*
  Draws the town scene and wires up the building picker.
*/
function renderTownPage() {
  const buildings = getTownBuildings();
  const isDefenseMode = currentState.mode === "Tower Defense";
  const buildingOptions = isDefenseMode ? DEFENSE_BUILDING_OPTIONS : BUILDING_OPTIONS;
  const completedMilestones = Object.values(currentState.progress || {})
    .reduce((total, count) => total + Math.max(0, Number(count) || 0), 0);
  const townLevel = Math.floor(completedMilestones / 3) + 1;
  const positions = [
    { left: 37, top: 44 }, { left: 56, top: 52 }, { left: 72, top: 40 },
    { left: 25, top: 59 }, { left: 45, top: 64 }, { left: 65, top: 63 },
    { left: 82, top: 59 }, { left: 32, top: 38 }
  ];

  const buildingMarkup = buildings.map((building, index) => {
    const position = positions[index % positions.length];
    return `
      <div class="town-structure ${building.type}" style="left:${position.left}%;top:${position.top}%"
        title="${building.name}, level ${building.level}">
        <div class="structure-roof"></div>
        <div class="structure-body">
          <span class="structure-window window-left"></span>
          <span class="structure-window window-right"></span>
          <span class="structure-door"></span>
        </div>
        <span class="structure-name">${building.name}</span>
        <span class="structure-level">Lv. ${building.level}</span>
      </div>`;
  }).join("");

  const pickerMarkup = buildingOptions.map((building, index) => `
    <button class="building-option" data-building-index="${index}" ${currentState.currency < building.cost ? "disabled" : ""}>
      <span class="option-icon ${building.type}"><i></i></span>
      <span><strong>${building.name}</strong><small>${building.description}</small></span>
      <b>${building.cost} ◆</b>
    </button>`).join("");

  dynamicPageContent.innerHTML = `
    <div class="town-page">
      <div class="town-page-heading">
        <div><p>YOUR VILLAGE</p><h2>Oakridge</h2><span>Make yourself at home. Your town grows as you learn.</span></div>
        <div class="town-heading-actions">
          <div class="town-level-pill"><span>✦</span> Town level ${townLevel}</div>
          <div class="town-mode-switch" role="group" aria-label="Town game mode">
            <button data-town-mode="Peaceful Builder" aria-pressed="${!isDefenseMode}">Peaceful</button>
            <button data-town-mode="Tower Defense" aria-pressed="${isDefenseMode}">Tower Defense</button>
          </div>
        </div>
      </div>
      <section class="town-world" aria-label="Illustrated view of your town">
        <div class="world-sky"></div>
        <div class="world-sun"></div>
        <div class="world-cloud cloud-left"></div><div class="world-cloud cloud-right"></div>
        <div class="world-hill hill-one"></div><div class="world-hill hill-two"></div>
        <div class="world-ground"></div>
        <div class="world-path"></div>
        <div class="town-tree tree-left"><i></i></div>
        <div class="town-tree tree-center"><i></i></div>
        <div class="town-tree tree-right"><i></i></div>
        <div class="town-flower flower-one">✿</div><div class="town-flower flower-two">✿</div>
        ${buildingMarkup}
        <div class="town-sign">Welcome to Oakridge!</div>
      </section>
      <div class="town-controls">
        <div><strong>${buildings.length} building${buildings.length === 1 ? "" : "s"}</strong><span>${isDefenseMode ? "Defense town · separate layout" : "Peaceful Builder · your creative village"}</span></div>
        <button class="account-submit" id="showBuildingPicker">＋ Place a building</button>
      </div>
      ${isDefenseMode ? `<p class="runner-notice">Tower Defense preview: this mode has its own saved layout. Monster waves and combat are planned for a later phase; your learning progress is unchanged.</p>` : ""}
      <section class="building-picker" id="buildingPicker" hidden>
        <div class="picker-heading"><div><h3>Choose a building</h3><p>Give your village a new place to explore.</p></div><button id="closeBuildingPicker" aria-label="Close building picker">×</button></div>
        <div class="building-options">${pickerMarkup}</div>
      </section>
    </div>`;

  document.getElementById("showBuildingPicker").addEventListener("click", () => {
    document.getElementById("buildingPicker").hidden = false;
  });
  document.getElementById("closeBuildingPicker").addEventListener("click", () => {
    document.getElementById("buildingPicker").hidden = true;
  });
  dynamicPageContent.querySelectorAll("[data-town-mode]").forEach(button => {
    button.addEventListener("click", async () => {
      const nextMode = button.dataset.townMode;
      if (nextMode === currentState.mode) return;
      const accepted = window.confirm(
        `Switch to ${nextMode}? Your learning progress stays intact, and each mode keeps a separate town layout.`
      );
      if (!accepted) return;
      const previousMode = currentState.mode;
      currentState.mode = nextMode;
      try {
        await saveState();
        renderTownPage();
      } catch (error) {
        currentState.mode = previousMode;
        showToast(error.message);
      }
    });
  });
  dynamicPageContent.querySelectorAll("[data-building-index]").forEach(button => {
    button.addEventListener("click", async () => {
      const option = buildingOptions[Number(button.dataset.buildingIndex)];
      if (!option) return;
      if (currentState.currency < option.cost) {
        showToast(`You need ${option.cost} coins. Complete a lesson or project to earn more.`);
        return;
      }
      button.disabled = true;
      const previousBuildings = getTownBuildings();
      const previousCurrency = currentState.currency;
      const modeKey = isDefenseMode ? "defense" : "peaceful";
      currentState.townsByMode[modeKey] = [...previousBuildings, { type: option.type, name: option.name, level: 1 }];
      currentState.currency -= option.cost;
      try {
        await saveState();
        updateProgressDisplay();
        renderTownPage();
        showToast(`${option.name} added to Oakridge for ${option.cost} coins.`);
      } catch (error) {
        currentState.townsByMode[modeKey] = previousBuildings;
        currentState.currency = previousCurrency;
        button.disabled = false;
        showToast(error.message);
      }
    });
  });
}

/*
  Language path content used by the Learn tabs and their starter lesson previews.
*/
const languagePaths = Object.fromEntries(Object.entries(lessonCatalog).map(([language, course]) => {
  const firstLesson = course.lessons[0];
  return [language, {
    icon: course.icon,
    lessons: course.lessons.length,
    description: course.description,
    curriculum: course.lessons,
    firstLesson: firstLesson.title,
    explanation: firstLesson.concept,
    code: firstLesson.code,
    question: firstLesson.question,
    choices: firstLesson.choices,
    answer: firstLesson.answer
  }];
}));

/*
  Escapes text before inserting it into HTML generated by this demo.
*/
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

/*
  Draws the five selectable learning paths and the currently selected path details.
*/
function renderLearnPage(selectedLanguage, selectedLesson = null) {
  const activeLanguage = languagePaths[selectedLanguage] ? selectedLanguage : "JavaScript";
  const path = languagePaths[activeLanguage];
  const completedLessons = Math.min(Number(currentState.progress[activeLanguage]) || 0, path.lessons);
  const progressPercent = Math.round(completedLessons / path.lessons * 100);
  const activeLessonIndex = selectedLesson === null
    ? Math.min(completedLessons, path.lessons - 1)
    : Math.max(0, Math.min(selectedLesson, path.lessons - 1));
  const lesson = path.curriculum[activeLessonIndex];
  const isUnlocked = activeLessonIndex <= completedLessons;
  const isCompleted = activeLessonIndex < completedLessons;
  const tabs = Object.keys(languagePaths).map(language => `
    <button class="language-tab" id="tab-${escapeHtml(language)}" role="tab"
      aria-selected="${language === activeLanguage}" aria-controls="languagePanel"
      data-language-tab="${escapeHtml(language)}">
      <span>${escapeHtml(languagePaths[language].icon)}</span>${escapeHtml(language)}
    </button>`).join("");
  const lessonRows = path.curriculum.map((item, index) => {
    const done = index < completedLessons;
    const unlocked = index <= completedLessons;
    return `<button class="curriculum-lesson ${done ? "is-complete" : ""} ${index === activeLessonIndex ? "is-current" : ""}"
      data-lesson-index="${index}" ${unlocked ? "" : "disabled"}
      aria-current="${index === activeLessonIndex ? "step" : "false"}">
      <span class="curriculum-lesson-number">${done ? "✓" : String(index + 1).padStart(2, "0")}</span>
      <span class="curriculum-lesson-copy"><strong>${escapeHtml(item.title)}</strong><small>${done ? "Completed" : unlocked ? "Ready to learn" : "Complete the lesson above to unlock"}</small></span>
      <span class="curriculum-lesson-arrow">${unlocked ? "→" : "🔒"}</span>
    </button>`;
  }).join("");

  dynamicPageContent.innerHTML = `
    <div class="learn-page">
      <div class="page-heading">
        <div><p>CHOOSE YOUR NEXT SKILL</p><h2>Learning paths</h2></div>
        <span class="friend-count">${Object.keys(languagePaths).length} paths · ${Object.values(languagePaths).reduce((n, item) => n + item.lessons, 0)} lessons</span>
      </div>
      <div class="language-tabs" role="tablist" aria-label="Programming language paths">${tabs}</div>
      <div class="curriculum-layout">
        <aside class="curriculum-list" aria-label="Course lessons">
          <div class="curriculum-list-heading"><strong>${escapeHtml(activeLanguage)}</strong><span>${completedLessons}/${path.lessons}</span></div>
          <div class="mini-progress"><span style="width:${progressPercent}%"></span></div>
          ${lessonRows}
        </aside>
        <section class="language-panel" id="languagePanel" role="tabpanel" aria-labelledby="tab-${escapeHtml(activeLanguage)}">
          <div class="language-panel-heading">
            <div class="path-icon ${pathClass(activeLanguage)}">${escapeHtml(path.icon)}</div>
            <div><p>LESSON ${activeLessonIndex + 1} OF ${path.lessons}</p><h3>${escapeHtml(lesson.title)}</h3></div>
          </div>
          <p class="language-description">${escapeHtml(lesson.concept)}</p>
          <pre class="lesson-example"><code>${escapeHtml(lesson.code)}</code></pre>
          ${!isUnlocked ? `<p class="completed-note">Finish the previous lesson to unlock this one.</p>`
            : isCompleted ? `<p class="completed-note">You completed this lesson and earned its rewards.</p>`
            : `<form class="lesson-quiz" id="lessonQuiz">
                <fieldset><legend>${escapeHtml(lesson.question)}</legend>
                  ${lesson.choices.map((choice, index) => `
                    <label><input type="radio" name="answer" value="${index}" required>${escapeHtml(choice)}</label>`).join("")}
                </fieldset>
                <button class="account-submit" type="submit">Check answer · earn 100 XP + 25 coins</button>
                <p id="quizFeedback" role="status" aria-live="polite"></p>
              </form>`}
          <div class="lesson-navigation">
            <button class="text-button" id="previousLesson" ${activeLessonIndex === 0 ? "disabled" : ""}>← Previous</button>
            <button class="text-button" id="nextLesson" ${activeLessonIndex >= completedLessons || activeLessonIndex >= path.lessons - 1 ? "disabled" : ""}>Next lesson →</button>
          </div>
          <button class="account-submit" id="openSandbox">Open the Code Playground</button>
        </section>
      </div>
      ${renderLearningHighlights(activeLanguage)}
    </div>`;

  dynamicPageContent.querySelectorAll("[data-language-tab]").forEach(tab => {
    tab.addEventListener("click", () => renderLearnPage(tab.dataset.languageTab));
  });
  dynamicPageContent.querySelectorAll("[data-lesson-index]").forEach(button => {
    button.addEventListener("click", () => renderLearnPage(activeLanguage, Number(button.dataset.lessonIndex)));
  });
  document.getElementById("previousLesson").addEventListener("click", () => renderLearnPage(activeLanguage, activeLessonIndex - 1));
  document.getElementById("nextLesson").addEventListener("click", () => renderLearnPage(activeLanguage, activeLessonIndex + 1));

  const lessonQuiz = document.getElementById("lessonQuiz");
  if (lessonQuiz) {
    lessonQuiz.addEventListener("submit", async event => {
      event.preventDefault();
      const selectedAnswer = Number(lessonQuiz.elements.answer.value);
      const feedback = document.getElementById("quizFeedback");
      if (selectedAnswer !== lesson.answer) {
        feedback.textContent = "Not quite. Review the example and try again.";
        feedback.className = "quiz-feedback incorrect";
        return;
      }
      const submit = lessonQuiz.querySelector("button[type=submit]");
      submit.disabled = true;
      try {
        await completeIntroLesson(activeLanguage, activeLessonIndex);
      } catch (error) {
        feedback.textContent = error.message;
        feedback.className = "quiz-feedback incorrect";
        submit.disabled = false;
      }
    });
  }
  document.getElementById("openSandbox").addEventListener("click", () => renderSandboxPage(activeLanguage));
}
function renderPlaceholderPage(name) {
  if (name === "Projects") {
    const cards = Object.entries(window.codeUpProjects || {}).map(([language, project]) => `
      <article class="project-library-card">
        <p class="section-kicker">${escapeHtml(language)}</p><h3>${escapeHtml(project.title)}</h3>
        <p>${escapeHtml(project.prompt)}</p>
        <button class="account-submit" data-open-project="${escapeHtml(language)}">Open project →</button>
      </article>`).join("");
    dynamicPageContent.innerHTML = `<div class="page-heading"><div><p>BUILD SOMETHING REAL</p><h2>Project library</h2></div><span class="friend-count">${Object.keys(window.codeUpProjects || {}).length} guided projects</span></div>
      <p class="language-description">Practice a skill by building a small project. Each project includes starter code, a hint, and a simple requirement check.</p>
      <div class="project-library-grid">${cards || "<p>Projects are loading. Refresh this page to try again.</p>"}</div>`;
    dynamicPageContent.querySelectorAll("[data-open-project]").forEach(button => button.addEventListener("click", () => {
      openPage("Learn");
      renderLearnPage(button.dataset.openProject);
    }));
    return;
  }

  if (name === "Coding Games") {
    const games = [
      { id:"predict", title:"Predict the Output", description:"Trace a few statements and choose the final value.", question:"let points = 4;\npoints += 3;\nconsole.log(points);", choices:["4","7","12"], answer:1, explain:"points starts at 4, then 3 is added. The final value is 7." },
      { id:"bug", title:"Find the Bug", description:"Spot the small mistake that causes the program to fail.", question:"const score = 10;\nconsole.log(socre);", choices:["The variable name is misspelled", "The number is too large", "console.log cannot show numbers"], answer:0, explain:"The variable is named score, but the program tries to read socre. Fix the spelling to use the declared variable." },
      { id:"logic", title:"Logic Check", description:"Use a condition to work out which branch runs.", question:"const age = 16;\nif (age >= 13) {\n  console.log('Teen');\n} else {\n  console.log('Child');\n}", choices:["Teen","Child","Both"], answer:0, explain:"16 is greater than or equal to 13, so the first branch runs." },
      { id:"sequence", title:"Sequence Puzzle", description:"Put the steps in the right order to build a simple program.", question:"Which order makes the most sense?", choices:["Output → create variable → calculate", "Create variable → calculate → output", "Calculate → output → create variable"], answer:1, explain:"First create the value, then calculate with it, then display the result." }
    ];
    const completed = currentState.challengeCompletions || {};
    dynamicPageContent.innerHTML = `<div class="page-heading"><div><p>PLAY TO PRACTICE</p><h2>Coding games</h2></div><span class="friend-count">${Object.keys(completed).length}/4 cleared</span></div>
      <div class="challenge-grid">${games.map(game => `<article class="challenge-card" data-game="${game.id}"><p class="section-kicker">MINI CHALLENGE</p><h3>${game.title}</h3><p>${game.description}</p><button class="account-submit" data-start-game="${game.id}">${completed[game.id] ? "Play again" : "Start challenge"} →</button><div class="challenge-stage" hidden></div></article>`).join("")}</div>`;
    games.forEach(game => {
      const card = dynamicPageContent.querySelector(`[data-game="${game.id}"]`);
      card.querySelector("[data-start-game]").addEventListener("click", () => {
        const stage = card.querySelector(".challenge-stage");
        stage.hidden = false;
        stage.innerHTML = `<div class="challenge-question"><pre>${escapeHtml(game.question)}</pre></div><div class="challenge-choices">${game.choices.map((choice, index) => `<button data-choice="${index}">${escapeHtml(choice)}</button>`).join("")}</div><p class="challenge-feedback" role="status" aria-live="polite"></p>`;
        stage.querySelectorAll("[data-choice]").forEach(choice => choice.addEventListener("click", async () => {
          const feedback = stage.querySelector(".challenge-feedback");
          if (Number(choice.dataset.choice) !== game.answer) {
            feedback.textContent = "Not quite — try another answer.";
            feedback.style.color = "#bd5a43";
            return;
          }
          feedback.textContent = `Correct! ${game.explain}`;
          feedback.style.color = "#238653";
          let firstClear = false;
          if (!currentState.challengeCompletions?.[game.id]) {
            const previousState = currentState;
            currentState = { ...currentState, challengeCompletions: { ...(currentState.challengeCompletions || {}), [game.id]: true }, xp: (Number(currentState.xp) || 0) + 25, currency: (Number(currentState.currency) || 0) + 5 };
            try {
              await saveState();
              firstClear = true;
              updateProgressDisplay();
            } catch (error) {
              currentState = previousState;
              updateProgressDisplay();
              showToast(`Challenge passed, but reward could not be saved: ${error.message}`);
            }
          }
          stage.querySelectorAll("button").forEach(button => button.disabled = true);
          if (firstClear) showToast("Challenge cleared! +25 XP · +5 coins");
          else if (currentState.challengeCompletions?.[game.id]) showToast("Challenge already cleared. Replay for practice!");
        }));
      });
    });
    return;
  }

  if (name === "Achievements") {
    const totalLessons = Object.values(currentState.progress || {}).reduce((sum, value) => sum + Math.max(0, Number(value) || 0), 0);
    const projectCount = Object.values(currentState.projectCompletions || {}).filter(Boolean).length;
    const gameCount = Object.values(currentState.challengeCompletions || {}).filter(Boolean).length;
    const milestones = [
      ["first-lesson","First Steps","Complete your first lesson.",totalLessons >= 1,"📘"],
      ["five-lessons","Curious Coder","Complete five lessons.",totalLessons >= 5,"🔎"],
      ["ten-lessons","Learning Streak","Complete ten lessons.",totalLessons >= 10,"🔥"],
      ["course-finish","Path Finder","Complete all eight lessons in a path.",Object.values(currentState.progress || {}).some(value => Number(value) >= 8),"🧭"],
      ["project","Maker","Finish a guided project.",projectCount >= 1,"🛠️"],
      ["challenge","Game On","Clear a coding challenge.",gameCount >= 1,"🎮"],
      ["all-games","Puzzle Pro","Clear all four coding challenges.",gameCount >= 4,"🧩"],
      ["town-builder","Town Builder","Build up your learning town.",getTownBuildings().length >= 4,"🏡"]
    ];
    const earned = milestones.filter(item => item[3]).length;
    dynamicPageContent.innerHTML = `<div class="page-heading"><div><p>CELEBRATE YOUR PROGRESS</p><h2>Achievements</h2></div><span class="friend-count">${earned}/${milestones.length} earned</span></div>
      <div class="achievement-grid">${milestones.map(item => `<article class="achievement-card ${item[3] ? "is-earned" : ""}"><div style="font-size:26px">${item[4]}</div><h3>${item[1]}</h3><p>${item[2]}</p><span class="achievement-status">${item[3] ? "✓ EARNED" : "NOT YET EARNED"}</span></article>`).join("")}</div>`;
    return;
  }

  dynamicPageContent.innerHTML = `<div class="page-heading"><div><p>CODEUP</p><h2>${escapeHtml(name)}</h2></div></div><p class="language-description">This section is not available yet.</p>`;
}

function renderLearningHighlights(language) {
  const project = window.codeUpProjects && window.codeUpProjects[language];
  return `
    <section class="learning-highlights" aria-label="Your learning plan">
      <div class="learning-highlights-heading">
        <div><p class="section-kicker">SMALL STEPS, REAL SKILLS</p><h2>Your learning plan</h2></div>
        <span>Beginner friendly</span>
      </div>
      <div class="learning-step-grid">
        <article class="learning-step-card">
          <span class="learning-step-number">01</span>
          <div><strong>Understand one idea</strong><p>Read a short example, then answer a quick question to check your understanding.</p></div>
        </article>
        <article class="learning-step-card">
          <span class="learning-step-number">02</span>
          <div><strong>${project ? "Make something of your own" : "Practice what you learned"}</strong><p>${project ? `Try the ${escapeHtml(project.title)} project. Hints are available if you get stuck.` : "Use the example above as a starting point and experiment in the private Sandbox."}</p></div>
        </article>
        <article class="learning-step-card">
          <span class="learning-step-number">03</span>
          <div><strong>See your progress grow</strong><p>Earn rewards for completed learning milestones, not time spent clicking.</p></div>
        </article>
      </div>
      <p class="learning-content-note">Work through the lessons in order, then apply the ideas in a guided project or the private Playground.</p>
    </section>`;
}

/*
  Returns the matching icon class for each learning-path card.
*/
function pathClass(language) {
  return {
    JavaScript: "js-icon",
    "HTML & CSS": "html-icon",
    Python: "python-icon",
    SQL: "sql-icon",
    "Code Reading": "reading-icon"
  }[language];
}

/*
  Provides private, account-owned snippets and starter templates.
  Running source is intentionally disabled until a separately isolated runner exists.
*/
async function renderSandboxPage(language, knownSnippets = null) {
  const activeLanguage = languagePaths[language] ? language : "JavaScript";
  let snippets = knownSnippets;
  if (!snippets) {
    try {
      snippets = (await apiRequest("/api/sandbox/snippets")).snippets;
    } catch (error) {
      dynamicPageContent.innerHTML = `
        <div class="sandbox-page">
          <button class="text-button" id="backToLearning">← Back to learning paths</button>
          <p class="form-error">${escapeHtml(error.message)}</p>
        </div>`;
      document.getElementById("backToLearning").addEventListener("click", () => renderLearnPage(activeLanguage));
      return;
    }
  }

  const draft = sandboxDrafts[activeLanguage] || {
    title: `My ${activeLanguage} snippet`,
    code: sandboxTemplates[activeLanguage],
    id: null
  };
  sandboxDrafts[activeLanguage] = draft;

  const languageTabs = Object.keys(languagePaths).map(item => `
    <button class="language-tab" role="tab" aria-selected="${item === activeLanguage}"
      data-sandbox-language="${escapeHtml(item)}">${escapeHtml(item)}</button>`).join("");
  const snippetRows = snippets.length
    ? snippets.map(snippet => `
        <article class="snippet-row">
          <button class="snippet-load" data-load-snippet="${escapeHtml(snippet.id)}">
            <strong>${escapeHtml(snippet.title)}</strong><small>${escapeHtml(snippet.language)}</small>
          </button>
          <button class="snippet-delete" data-delete-snippet="${escapeHtml(snippet.id)}" aria-label="Delete ${escapeHtml(snippet.title)}">×</button>
        </article>`).join("")
    : `<p class="snippet-empty">Your private snippets will appear here.</p>`;

  dynamicPageContent.innerHTML = `
    <div class="sandbox-page">
      <button class="text-button" id="backToLearning">← Back to learning paths</button>
      <div class="page-heading sandbox-heading">
        <div><p>SAFE EXPERIMENTATION</p><h2>The Sandbox</h2><span>A private, no-pressure workspace. It never gives XP, coins, badges, or quest credit.</span></div>
        <span class="private-pill">Private by default</span>
      </div>
      <div class="sandbox-workspace">
        <section class="sandbox-editor">
          <div class="sandbox-editor-top"><strong>Code workspace</strong><span>Starter templates available</span></div>
          <div class="language-tabs sandbox-language-tabs" role="tablist" aria-label="Sandbox language">${languageTabs}</div>
          <div class="editor-tools">
            <label for="snippetTitle">Snippet name</label>
            <input id="snippetTitle" maxlength="48" value="${escapeHtml(draft.title)}">
            <button class="text-button" id="resetTemplate">Reset to starter template</button>
          </div>
          <label class="sr-only" for="sandboxCode">Sandbox code editor</label>
          <textarea id="sandboxCode" spellcheck="false" maxlength="20000" aria-label="${escapeHtml(activeLanguage)} sandbox editor">${escapeHtml(draft.code)}</textarea>
          <div class="editor-actions">
            <button class="account-submit" id="saveSnippet">Save private snippet</button>
            <button class="account-submit run-code-button" id="runCode" type="button">Run code</button>
          </div>
          <section class="sandbox-output" id="sandboxOutput" aria-live="polite" hidden>
            <div class="sandbox-output-heading"><strong>Output</strong><button id="clearSandboxOutput" type="button">Clear</button></div>
            <pre id="sandboxOutputText"></pre>
          </section>
          <p class="runner-notice" id="runnerNotice">Practice runs locally in your browser. JavaScript and Python support beginner syntax, SQL uses a sample student table, and HTML/CSS renders in an isolated preview. This is guided practice rather than a full language runtime; no code is sent to the CodeUp server.</p>
        </section>
        <aside class="snippet-library">
          <div><h3>My snippets</h3><p>Private and kept separate from lessons.</p></div>
          <div class="snippet-list">${snippetRows}</div>
        </aside>
      </div>
      <div class="sandbox-rules">
        <span>No grading</span><span>No XP or coins</span><span>No badge credit</span><span>Never public</span>
      </div>
    </div>`;

  document.getElementById("backToLearning").addEventListener("click", () => renderLearnPage(activeLanguage));
  document.getElementById("sandboxCode").addEventListener("input", event => {
    draft.code = event.target.value;
  });
  document.getElementById("snippetTitle").addEventListener("input", event => {
    draft.title = event.target.value;
  });
  document.getElementById("resetTemplate").addEventListener("click", () => {
    draft.code = sandboxTemplates[activeLanguage];
    draft.title = `My ${activeLanguage} snippet`;
    draft.id = null;
    renderSandboxPage(activeLanguage, snippets);
  });
  dynamicPageContent.querySelectorAll("[data-sandbox-language]").forEach(tab => {
    tab.addEventListener("click", () => renderSandboxPage(tab.dataset.sandboxLanguage, snippets));
  });
  document.getElementById("saveSnippet").addEventListener("click", async () => {
    const saveButton = document.getElementById("saveSnippet");
    saveButton.disabled = true;
    draft.title = document.getElementById("snippetTitle").value.trim();
    draft.code = document.getElementById("sandboxCode").value;
    const body = JSON.stringify({ title: draft.title, language: activeLanguage, code: draft.code });
    try {
      if (draft.id) {
        await apiRequest(`/api/sandbox/snippets/${draft.id}`, { method: "PUT", body });
      } else {
        const saved = await apiRequest("/api/sandbox/snippets", { method: "POST", body });
        draft.id = saved.snippet.id;
      }
      showToast("Private snippet saved.");
      renderSandboxPage(activeLanguage);
    } catch (error) {
      showToast(error.message);
    } finally {
      const liveSaveButton = document.getElementById("saveSnippet");
      if (liveSaveButton) liveSaveButton.disabled = false;
    }
  });
  dynamicPageContent.querySelectorAll("[data-load-snippet]").forEach(button => {
    button.addEventListener("click", () => {
      const snippet = snippets.find(item => item.id === button.dataset.loadSnippet);
      if (!snippet) return;
      sandboxDrafts[snippet.language] = {
        id: snippet.id,
        title: snippet.title,
        code: snippet.code
      };
      renderSandboxPage(snippet.language, snippets);
    });
  });
  dynamicPageContent.querySelectorAll("[data-delete-snippet]").forEach(button => {
    button.addEventListener("click", async () => {
      try {
        await apiRequest(`/api/sandbox/snippets/${button.dataset.deleteSnippet}`, { method: "DELETE" });
        Object.values(sandboxDrafts).forEach(savedDraft => {
          if (savedDraft.id === button.dataset.deleteSnippet) savedDraft.id = null;
        });
        showToast("Private snippet deleted.");
        renderSandboxPage(activeLanguage);
      } catch (error) {
        showToast(error.message);
      }
    });
  });
}

/*
  Loads accepted friends and request queues from the server and binds their actions.
*/
async function renderFriendsPage() {
  dynamicPageContent.innerHTML = `<div class="friends-page"><p>Loading friends…</p></div>`;
  let result;
  try {
    result = await apiRequest("/api/friends");
  } catch (error) {
    dynamicPageContent.innerHTML = `
      <div class="friends-page">
        <div class="page-heading"><div><p>YOUR COMMUNITY</p><h2>Friends</h2></div></div>
        <p class="form-error">${escapeHtml(error.message)}</p>
        <button class="account-submit" id="retryFriends">Try again</button>
      </div>`;
    document.getElementById("retryFriends").addEventListener("click", renderFriendsPage);
    return;
  }

  const friends = result.friends.map(friend => `
    <div class="friend-row">
      <span class="friend-avatar">${escapeHtml(friend.name.slice(0, 2).toUpperCase())}</span>
      <div><strong>${escapeHtml(friend.name)}</strong><small>@${escapeHtml(friend.username)}</small></div>
      <span class="friend-status">Friend</span>
      <button class="remove-friend" data-remove-friend="${escapeHtml(friend.id)}">Remove</button>
    </div>`).join("");
  const incoming = result.incoming.map(request => `
    <div class="friend-row">
      <span class="friend-avatar">${escapeHtml(request.name.slice(0, 2).toUpperCase())}</span>
      <div><strong>${escapeHtml(request.name)}</strong><small>@${escapeHtml(request.username)}</small></div>
      <button class="request-action" data-request-id="${escapeHtml(request.id)}" data-request-status="accepted">Accept</button>
      <button class="remove-friend" data-request-id="${escapeHtml(request.id)}" data-request-status="rejected">Decline</button>
    </div>`).join("");
  const outgoing = result.outgoing.map(request => `
    <div class="outgoing-request"><span>@${escapeHtml(request.username)}</span><small>Request pending</small></div>`).join("");

  dynamicPageContent.innerHTML = `
    <div class="friends-page">
      <div class="page-heading">
        <div><p>YOUR COMMUNITY</p><h2>Friends</h2></div>
        <span class="friend-count">${result.friends.length} friend${result.friends.length === 1 ? "" : "s"}</span>
      </div>
      <form class="add-friend-form" id="addFriendForm">
        <label for="friendUsername">Find a CodeUp user by username</label>
        <div>
          <input id="friendUsername" type="text" pattern="[A-Za-z0-9_]{3,20}" placeholder="friend_username" required>
          <button type="submit">Send request</button>
        </div>
      </form>
      ${result.incoming.length ? `<section class="friend-section"><h3>Friend requests</h3><div class="friend-list">${incoming}</div></section>` : ""}
      <section class="friend-section">
        <h3>Your friends</h3>
        <div class="friend-list">${friends || `<div class="empty-friends"><span>♧</span><strong>No friends yet</strong><p>Send a request using a friend's CodeUp username.</p></div>`}</div>
      </section>
      ${outgoing ? `<section class="friend-section"><h3>Sent requests</h3>${outgoing}</section>` : ""}
    </div>`;

  document.getElementById("addFriendForm").addEventListener("submit", async event => {
    event.preventDefault();
    const username = document.getElementById("friendUsername").value.trim();
    try {
      await apiRequest("/api/friend-requests", {
        method: "POST",
        body: JSON.stringify({ username })
      });
      await renderFriendsPage();
      showToast(`Friend request sent to @${username}.`);
    } catch (error) {
      showToast(error.message);
    }
  });

  dynamicPageContent.querySelectorAll("[data-request-id]").forEach(button => {
    button.addEventListener("click", async () => {
      try {
        await apiRequest(`/api/friend-requests/${button.dataset.requestId}/respond`, {
          method: "POST",
          body: JSON.stringify({ status: button.dataset.requestStatus })
        });
        await renderFriendsPage();
        showToast(button.dataset.requestStatus === "accepted" ? "Friend request accepted." : "Friend request declined.");
      } catch (error) {
        showToast(error.message);
      }
    });
  });

  dynamicPageContent.querySelectorAll("[data-remove-friend]").forEach(button => {
    button.addEventListener("click", async () => {
      try {
        await apiRequest(`/api/friends/${button.dataset.removeFriend}`, { method: "DELETE" });
        await renderFriendsPage();
        showToast("Friend removed.");
      } catch (error) {
        showToast(error.message);
      }
    });
  });
}

/*
  Generates the personalized settings page and allows profile updates.
*/
function renderSettingsPage() {
  const profile = currentUser || { name: "Guest Learner", username: "guest", goal: "JavaScript" };
  const settings = currentState.settings || DEFAULT_STATE.settings;
  dynamicPageContent.innerHTML = `
    <div class="settings-page">
      <div class="page-heading"><div><p>YOUR ACCOUNT</p><h2>Settings</h2></div></div>
      <form class="settings-form" id="settingsForm">
        <label>Display name<input id="settingsName" type="text" maxlength="24" value="${escapeHtml(profile.name)}" required></label>
        <label>Username<input id="settingsUsername" type="text" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" value="${escapeHtml(profile.username)}" required></label>
        <label>Learning goal
          <select id="settingsGoal">
            <option ${profile.goal === "JavaScript" ? "selected" : ""}>JavaScript</option>
            <option ${profile.goal === "HTML & CSS" ? "selected" : ""}>HTML &amp; CSS</option>
            <option ${profile.goal === "Python" ? "selected" : ""}>Python</option>
            <option ${profile.goal === "SQL" ? "selected" : ""}>SQL</option>
            <option ${profile.goal === "Code Reading" ? "selected" : ""}>Code Reading</option>
          </select>
        </label>
        <div class="settings-section-title"><h3>Privacy &amp; preferences</h3><p>Choose what you share and how CodeUp behaves.</p></div>
        <label>Theme
          <select id="settingsTheme">
            <option value="light" ${settings.theme === "light" ? "selected" : ""}>Light</option>
            <option value="dark" ${settings.theme === "dark" ? "selected" : ""}>Dark</option>
          </select>
        </label>
        <label>Badge visibility
          <select id="settingsBadgeVisibility">
            <option value="private" ${settings.badgeVisibility === "private" ? "selected" : ""}>Private</option>
            <option value="friends" ${settings.badgeVisibility  === "friends" ? "selected" : ""}>Friends only</option>
            <option value="public" ${settings.badgeVisibility === "public" ? "selected" : ""}>Public</option>
          </select>
        </label>
        <div class="settings-section-title"><h3>Accessibility &amp; status</h3><p>Choose optional sounds, alerts, and motion.</p></div>
        <label class="preference-toggle"><input id="settingsAudio" type="checkbox" ${settings.audio ? "checked" : ""}> Sound effects</label>
        <label class="preference-toggle"><input id="settingsNotifications" type="checkbox" ${settings.notifications ? "checked" : ""}> Notifications</label>
        <label class="preference-toggle"><input id="settingsReducedMotion" type="checkbox" ${settings.reducedMotion ? "checked" : ""}> Reduce motion</label>
        <label class="preference-toggle"><input id="settingsOnlineStatus" type="checkbox" ${settings.onlineStatus ? "checked" : ""}> Show me as online</label>
        <div class="settings-actions">
          <button class="account-submit" type="submit">Save changes</button>
          <button class="logout-button" id="logoutButton" type="button">Sign out</button>
        </div>
      </form>
    </div>`;

  const settingsForm = document.getElementById("settingsForm");
  settingsForm.addEventListener("submit", async event => {
    event.preventDefault();
    const saveButton = settingsForm.querySelector('button[type="submit"]');
    const previousState = currentState;
    const nextState = {
      ...currentState,
      settings: {
        ...currentState.settings,
        theme: document.getElementById("settingsTheme").value,
        badgeVisibility: document.getElementById("settingsBadgeVisibility").value,
        audio: document.getElementById("settingsAudio").checked,
        notifications: document.getElementById("settingsNotifications").checked,
        reducedMotion: document.getElementById("settingsReducedMotion").checked,
        onlineStatus: document.getElementById("settingsOnlineStatus").checked
      }
    };

    saveButton.disabled = true;
    try {
      const result = await apiRequest("/api/profile", {
        method: "PUT",
        body: JSON.stringify({
          name: document.getElementById("settingsName").value.trim(),
          username: document.getElementById("settingsUsername").value.trim(),
          goal: document.getElementById("settingsGoal").value
        })
      });
      currentUser = result.user;
      applyProfile(currentUser);
      currentState = nextState;
      try {
        await saveState();
      } catch (error) {
        currentState = previousState;
        applyPreferences();
        updateProgressDisplay();
        showToast(`Profile saved, but preferences could not be saved: ${error.message}`);
        return;
      }
      applyPreferences();
      updateProgressDisplay();
      showToast("Settings saved.");
    } catch (error) {
      showToast(error.message);
    } finally {
      saveButton.disabled = false;
    }
  });

  document.getElementById("logoutButton").addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
      currentUser = null;
      currentState = { ...DEFAULT_STATE };
      applyPreferences();
      document.getElementById("sidebarName").textContent = "New Learner";
      document.querySelector(".avatar").textContent = "AM";
      document.querySelector(".hero-copy h2").textContent = "CSS Layout Basics";
      updateProgressDisplay();
      openPage("Home");
      accountForm.reset();
      setAuthMode("login");
      accountOverlay.classList.remove("hidden");
    } catch (error) {
      showToast(error.message);
      button.disabled = false;
    }
  });
}

function setAuthMode(mode) {
  authMode = mode;
  const isRegistering = mode === "register";
  document.getElementById("accountTitle").textContent = isRegistering ? "Create your account" : "Sign in";
  document.getElementById("accountSubtitle").textContent = isRegistering
    ? "Create an account to save your progress and connect with friends."
    : "Sign in to continue your learning and access your saved progress.";
  accountForm.querySelectorAll(".register-field").forEach(field => {
    field.hidden = !isRegistering;
    field.querySelectorAll("input").forEach(input => {
      input.disabled = !isRegistering;
      input.required = isRegistering && input.type !== "radio";
    });
  });
  document.getElementById("accountSubmit").firstChild.textContent = isRegistering ? "Create account " : "Sign in ";
  authModeToggle.textContent = isRegistering
    ? "Already have an account? Sign in"
    : "Need an account? Create one";
  accountError.hidden = true;
  accountError.textContent = "";
}

authModeToggle.addEventListener("click", () => {
  setAuthMode(authMode === "register" ? "login" : "register");
});

accountForm.addEventListener("submit", async event => {
  event.preventDefault();
  const submitButton = document.getElementById("accountSubmit");
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const request = authMode === "register"
    ? {
        path: "/api/auth/register",
        body: {
          name: document.getElementById("displayName").value.trim(),
          username: document.getElementById("username").value.trim(),
          email,
          password,
          goal: accountForm.elements.goal.value
        }
      }
    : { path: "/api/auth/login", body: { email, password } };

  submitButton.disabled = true;
  accountError.hidden = true;
  try {
    const result = await apiRequest(request.path, {
      method: "POST",
      body: JSON.stringify(request.body)
    });
    currentUser = result.user;
    applyProfile(currentUser);
    await loadState();
    accountOverlay.classList.add("hidden");
  } catch (error) {
    accountError.textContent = error.message;
    accountError.hidden = false;
  } finally {
    submitButton.disabled = false;
  }
});

navItems.forEach(item => {
  item.addEventListener("click", () => openPage(item.dataset.page));
});

document.querySelectorAll(".nav-group-toggle").forEach(toggle => {
  toggle.addEventListener("click", () => {
    const group = toggle.closest(".nav-group");
    const submenu = group.querySelector(".nav-submenu");
    const opening = submenu.hidden;
    submenu.hidden = !opening;
    toggle.setAttribute("aria-expanded", String(opening));
  });
});
document.querySelectorAll(".nav-subitem").forEach(item => {
  item.addEventListener("click", () => openPage(item.dataset.page));
});

document.querySelector(".brand").addEventListener("click", event => {
  event.preventDefault();
  openPage("Home");
});

document.getElementById("profileButton").addEventListener("click", () => openPage("Settings"));

document.getElementById("notificationButton").addEventListener("click", () => {
  showToast(currentState.settings.notifications === false
    ? "Notifications are turned off in Settings."
    : "You're all caught up.");
});

document.getElementById("continueButton").addEventListener("click", () => {
  openPage("Learn");
  document.getElementById("startLessonButton").click();
});

document.getElementById("startProjectButton").addEventListener("click", () => {
  openPage("Learn");
  renderLearnPage("JavaScript");
  window.setTimeout(() => {
    document.getElementById("learningProject")?.scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("projectCode")?.focus({ preventScroll: true });
  }, 0);
});

document.querySelectorAll("[data-language]").forEach(button => {
  button.addEventListener("click", () => {
    openPage("Learn");
    renderLearnPage(button.dataset.language);
  });
});

document.querySelector(".town-arrow").addEventListener("click", () => openPage("Your Town"));

document.querySelector(".streak-card .card-heading button").addEventListener("click", () => {
  const streak = Number(currentState.streak) || 0;
  showToast(`Your learning streak is ${streak} day${streak === 1 ? "" : "s"}.`);
});

document.querySelectorAll("[data-page-link]").forEach(link => {
  link.addEventListener("click", () => openPage(link.dataset.pageLink));
});

async function initializeAccount() {
  try {
    const result = await apiRequest("/api/auth/me");
    if (!result.user) {
      guestMode = true;
      currentUser = null;
      await loadState();
      accountOverlay.classList.add("hidden");
      showToast("You're exploring CodeUp as a guest. Your learning progress is saved in this browser.");
      return;
    }
    currentUser = result.user;
    applyProfile(currentUser);
    await loadState();
    accountOverlay.classList.add("hidden");
  } catch (error) {
    // Static hosts such as GitHub Pages do not run the Node.js API.
    // Let visitors explore the complete browser-based learning experience anyway.
    guestMode = true;
    currentUser = null;
    try {
      await loadState();
    } catch (stateError) {
      console.warn("Guest state could not be loaded:", stateError);
      currentState = { ...DEFAULT_STATE };
      applyPreferences();
      updateProgressDisplay();
    }
    accountOverlay.classList.add("hidden");
    showToast("Welcome to CodeUp! Guest mode is active; progress is saved on this browser.");
  }
}

window.completeIntroLesson = completeIntroLesson;
window.refreshProgressDisplay = state => {
  if (state) currentState = { ...currentState, ...state };
  updateProgressDisplay();
};

document.getElementById("dayGreeting").textContent = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric"
}).format(new Date());

setAuthMode("register");
initializeAccount();