/*
  script.js: starts the app and draws the main pages.

  How this file is organized:
    1. The frame around every page: menu, top bar, and account details
    2. Home
    3. The Playground
    4. Your Town
    5. Achievements, Community, and Settings
    6. Moving between pages, and start-up

  Lessons and projects are in lessons.js, and games are in games.js.
*/
import { lessonCatalog } from "./curriculum-data.js";
import { createWorkbench } from "./sandbox-runner.js";
import { renderLearn, renderLesson, renderProjects, renderProject, lessonLink, pathBadge, SLUGS, languageFromSlug } from "./lessons.js";
import { renderGames, renderGame, renderReview, renderDefense } from "./games.js";
import { townScene, buildingArt, BUILDING_OPTIONS, DEFENSE_BUILDING_OPTIONS, SPOTS, MAX_LEVEL } from "./town-art.js";
import { escapeHtml, icon, coin, showToast, countTo, calmMotion, playSound } from "./ui.js";
import {
  app, api, profile, loadState, updateState, onStateChange, levelInfo, nextLesson, lessonsDone, totalLessonsDone, projectsDone, gamesDone,
  townBuildings, townLevel, reviewedToday, dateKey, daysAgo, LANGUAGES, XP_PER_LEVEL, GAME_IDS
} from "./state.js";

const view = document.getElementById("view");
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

/* ==================== 1. The frame around every page ==================== */

document.querySelectorAll("[data-icon]").forEach(element => { element.innerHTML = icon(element.dataset.icon); });

// Updates every number that is always on the screen.
function updateFrame() {
  const { level, inLevel, name } = levelInfo();
  const person = profile();
  countTo(document.getElementById("currencyAmount"), Number(app.state.currency) || 0);
  countTo(document.getElementById("streakAmount"), Number(app.state.streak) || 0);
  document.getElementById("sidebarName").textContent = person.name;
  document.getElementById("sidebarLevel").textContent = `Level ${level}, ${name}`;
  document.getElementById("sidebarXp").style.setProperty("--fill", inLevel / XP_PER_LEVEL);
  // "Ada Lovelace" becomes "AL" for the round picture.
  document.querySelector(".avatar").textContent = person.name.split(/\s+/).filter(Boolean).map(part => part[0]).join("").slice(0, 2).toUpperCase() || "?";
  const dark = app.state.settings.theme === "dark";
  const themeButton = document.getElementById("themeButton");
  themeButton.innerHTML = icon(dark ? "sun" : "moon");
  themeButton.setAttribute("aria-label", dark ? "Switch to the light theme" : "Switch to the dark theme");
  updateNotifications();
}
onStateChange(updateFrame);

// The red dots appear only when a friend request is waiting and alerts are on.
function updateNotifications() {
  const quiet = app.state.settings.notifications === false || app.waitingRequests === 0;
  document.querySelectorAll(".notification-dot, .nav-dot").forEach(dot => { dot.hidden = quiet; });
  document.getElementById("notificationButton").setAttribute("aria-label", quiet ? "Notifications" : `Notifications: ${plural(app.waitingRequests, "friend request")} waiting`);
}
async function checkForFriendRequests() {
  if (!app.user) return; // Guests cannot have friend requests.
  try {
    app.waitingRequests = (await api("/api/friends")).incoming.length;
    updateNotifications();
  } catch (error) { console.warn("Friend requests could not be checked:", error.message); }
}
window.addEventListener("focus", checkForFriendRequests);

document.getElementById("notificationButton").addEventListener("click", () => {
  if (app.state.settings.notifications === false) showToast("Notifications are turned off in Settings.");
  else if (app.waitingRequests) go("community");
  else showToast("You're all caught up.");
});
document.getElementById("themeButton").addEventListener("click", () => {
  updateState(state => { state.settings.theme = state.settings.theme === "dark" ? "light" : "dark"; }).catch(error => showToast(error.message));
});

// Menu groups open and close. On a phone they open above the bar, one at a time.
const phone = window.matchMedia("(max-width: 820px)");
const toggles = [...document.querySelectorAll(".nav-group-toggle")];
const setGroup = (toggle, open) => {
  toggle.setAttribute("aria-expanded", String(open));
  document.getElementById(toggle.getAttribute("aria-controls")).hidden = !open;
};
const resetGroups = () => toggles.forEach(toggle => setGroup(toggle, !phone.matches));
phone.addEventListener("change", resetGroups);
resetGroups();
toggles.forEach(toggle => toggle.addEventListener("click", () => {
  const open = toggle.getAttribute("aria-expanded") !== "true";
  if (phone.matches) toggles.forEach(item => setGroup(item, false));
  setGroup(toggle, open);
}));
document.addEventListener("click", event => { if (phone.matches && !event.target.closest(".nav-group")) resetGroups(); });
document.addEventListener("keydown", event => { if (event.key === "Escape" && phone.matches) resetGroups(); });

/* ==================== 2. Home ==================== */

const SHOWCASE_TOWN = [["town-hall", 1], ["library", 1], ["cafe", 1], ["cottage", 1], ["observatory", 1], ["windmill", 1], ["workshop", 1], ["cottage", 1], ["garden", 1]].map(([type, level]) => ({ type, name: "", level }));
const DEMO_CODE = 'const houses = ["cafe", "library", "garden"];\nlet lights = 0;\n\nfor (const house of houses) {\n  lights += 1;\n  console.log(`${house} is lit!`);\n}\n\nconsole.log(`${lights} lights on`);';

function renderHome() {
  const next = nextLesson();
  const isNew = totalLessonsDone() === 0;
  const activeDates = new Set(Array.isArray(app.state.activityDates) ? app.state.activityDates : []);
  const week = Array.from({ length: 7 }, (_, i) => daysAgo(6 - i));
  const { level, inLevel, name } = levelInfo();
  const start = next ? lessonLink(next.language, next.index) : "#/projects";
  view.innerHTML = `
    <section class="hero">
      <div class="hero-scene">${townScene(isNew ? SHOWCASE_TOWN : townBuildings("Peaceful Builder"), { sky: 170 })}</div>
      <div class="hero-copy">
        <h1 tabindex="-1">${isNew ? "Learn to code. Build your world." : `Welcome back, ${escapeHtml(profile().name)}`}</h1>
        <p>${isNew ? "Write real code in short lessons. Every lesson you finish earns coins to grow a town of your own."
          : next ? `Next stop: ${escapeHtml(next.lesson.title)}, lesson ${next.index + 1} of the ${escapeHtml(next.language)} path.` : "You finished every lesson. Oakridge has never looked better."}</p>
        <div class="hero-actions"><a class="button big" id="continueButton" href="${start}">${isNew ? "Start your first lesson" : next ? "Continue learning" : "Build a project"}</a>
          <a class="button big light" href="${isNew ? "#/playground" : "#/town"}">${isNew ? "Try the playground" : "Visit your town"}</a></div>
      </div>
    </section>
    <section class="today">
      <article class="today-card"><h2>${icon("flame")}${plural(Number(app.state.streak) || 0, "day")} in a row</h2>
        <div class="week">${week.map(date => { const active = activeDates.has(dateKey(date)); return `<div class="${active ? "is-active" : ""}"><span>${date.toLocaleDateString(undefined, { weekday: "narrow" })}</span><b aria-label="${date.toLocaleDateString(undefined, { weekday: "long" })}: ${active ? "active" : "not active"}">${active ? icon("check") : ""}</b></div>`; }).join("")}</div>
        <small>Best so far: ${plural(Math.max(Number(app.state.bestStreak) || 0, Number(app.state.streak) || 0), "day")}</small></article>
      <article class="today-card"><h2>${icon("medal")}Level ${level}</h2><p>${name}</p><div class="bar"><span style="--fill:${inLevel / XP_PER_LEVEL}"></span></div><small>${XP_PER_LEVEL - inLevel} XP to level ${level + 1}</small></article>
      <a class="today-card is-link" href="${isNew ? start : "#/review"}"><h2>${icon("refresh")}Daily review</h2><p>${isNew ? "Unlocks after your first lesson." : reviewedToday() ? "Finished for today. Well done!" : "Five quick questions to keep it fresh."}</p>
        <span class="card-action">${isNew ? "Start a lesson" : reviewedToday() ? "Practice again" : "Start review"}${icon("right")}</span></a>
    </section>
    <section class="block"><div class="block-head"><h2>Choose a path</h2><p>Five paths, eight lessons each. Start anywhere.</p></div>
      <div class="path-grid">${LANGUAGES.map((language, i) => { const done = lessonsDone(language); const total = lessonCatalog[language].lessons.length; return `
        <a class="path-card is-${SLUGS[language]}" href="#/learn/${SLUGS[language]}" style="--i:${i}">${pathBadge(language)}<strong>${escapeHtml(language)}</strong><p>${escapeHtml(lessonCatalog[language].description)}</p>
          <div class="bar"><span style="--fill:${done / total}"></span></div><small>${done === total ? "Path complete" : `${done} of ${total} lessons`}</small></a>`; }).join("")}</div></section>
    <section class="block demo"><div class="block-head"><h2>See inside the code</h2><p>Step through any program and watch every variable change, one line at a time. Edit it and run it again.</p></div><div data-bench-box></div></section>`;
  createWorkbench(view.querySelector("[data-bench-box]"), { code: DEMO_CODE, language: "JavaScript", autoStep: true });
}

/* ==================== 3. The Playground ==================== */

const EXAMPLES = {
  JavaScript: [["Hello, world", 'console.log("Hello, world!");'], ["Countdown", 'for (let n = 5; n > 0; n--) {\n  console.log(n);\n}\nconsole.log("Lift off!");'], ["FizzBuzz", 'for (let n = 1; n <= 15; n++) {\n  let word = "";\n  if (n % 3 === 0) word += "Fizz";\n  if (n % 5 === 0) word += "Buzz";\n  console.log(word || n);\n}'], ["Top scores", 'const scores = [72, 95, 88, 61];\nconst passed = scores.filter(score => score >= 70);\nconsole.log("Passed:", passed);\nconsole.log("Best:", Math.max(...scores));']],
  "HTML & CSS": [["Hello, world", "<h1>Hello, world!</h1>\n<style>\nh1 { color: rebeccapurple; }\n</style>"], ["Button", '<button class="big">Press me</button>\n<style>\n.big {\n  background: tomato;\n  color: white;\n  font-size: 20px;\n  padding: 14px 28px;\n  border: 0;\n  border-radius: 14px;\n}\n.big:hover { background: orangered; }\n</style>'], ["Bouncing ball", '<div class="ball"></div>\n<style>\n.ball {\n  width: 60px;\n  height: 60px;\n  margin-top: 90px;\n  border-radius: 50%;\n  background: dodgerblue;\n  animation: bounce 0.6s ease-in infinite alternate-reverse;\n}\n@keyframes bounce {\n  to { transform: translateY(-80px); }\n}\n</style>']],
  Python: [["Hello, world", 'print("Hello, world!")'], ["Times table", "number = 7\nfor i in range(1, 11):\n    print(f\"{number} x {i} = {number * i}\")"], ["Word counter", 'sentence = "the cat and the dog and the bird"\ncounts = {}\nfor word in sentence.split():\n    counts[word] = counts.get(word, 0) + 1\nfor word, total in counts.items():\n    print(word, total)'], ["Age next year", 'age = int(input("How old are you? "))\nprint("Next year you will be", age + 1)']],
  SQL: [["All students", "SELECT * FROM students;"], ["Best grades", "SELECT name, grade\nFROM students\nWHERE grade > 80\nORDER BY grade DESC\nLIMIT 3;"], ["Club averages", "SELECT clubs.club_name, COUNT(*) AS members, AVG(grade) AS average\nFROM students\nJOIN clubs ON students.club_id = clubs.id\nGROUP BY clubs.club_name\nORDER BY average DESC;"]]
};
const drafts = {}; // Code that has not been saved yet, for each language.

async function renderPlayground(slug) {
  const language = EXAMPLES[languageFromSlug(slug)] ? languageFromSlug(slug) : EXAMPLES[profile().goal] ? profile().goal : "JavaScript";
  const draft = drafts[language] ??= { id: null, title: `My ${language} code`, code: EXAMPLES[language][0][1] };
  view.innerHTML = `
    <header class="page-head"><div><h1 tabindex="-1">Playground</h1><p>Your own space to experiment. Nothing here is graded, and nothing can break.</p></div></header>
    <div class="play-bar"><nav class="segmented" aria-label="Language">${Object.keys(EXAMPLES).map(item => `<a href="#/playground/${SLUGS[item]}" ${item === language ? 'aria-current="page"' : ""}>${escapeHtml(item)}</a>`).join("")}</nav>
      <label class="example-picker">Example <select id="examplePicker"><option value="">Choose one</option>${EXAMPLES[language].map(([title], i) => `<option value="${i}">${escapeHtml(title)}</option>`).join("")}</select></label></div>
    <div data-bench-box></div>
    ${language === "SQL" ? `<p class="fine-print">Practice tables: students (id, name, grade, club_id) and clubs (id, club_name). They reset on every run.</p>` : language === "HTML & CSS" ? "" : `<p class="fine-print">This runs in a safe practice version of ${language} made for beginners, right here in your browser.</p>`}
    <section class="block snippets"><div class="block-head"><h2>Saved code</h2><p>${app.user ? "Only you can see it." : "Saved in this browser."}</p></div>
      <form class="save-row" id="saveForm"><label for="snippetTitle">Name</label><input id="snippetTitle" maxlength="48" required value="${escapeHtml(draft.title)}"><button class="button small" type="submit">${icon("save")}Save</button></form>
      <div class="snippet-list" data-snippets><p class="bench-empty">Loading...</p></div></section>`;
  const bench = createWorkbench(view.querySelector("[data-bench-box]"), { code: draft.code, language, resetTo: EXAMPLES[language][0][1], onChange: code => { draft.code = code; } });
  const title = document.getElementById("snippetTitle");
  title.addEventListener("input", () => { draft.title = title.value; });
  document.getElementById("examplePicker").addEventListener("change", event => {
    const example = EXAMPLES[language][Number(event.target.value)];
    if (event.target.value === "" || !example) return;
    bench.editor.value = example[1];
    Object.assign(draft, { id: null, title: example[0] });
    title.value = example[0];
  });
  const list = view.querySelector("[data-snippets]");
  let snippets = [];
  const drawSnippets = async () => {
    try { snippets = (await api("/api/sandbox/snippets")).snippets; }
    catch (error) { list.innerHTML = `<p class="form-error">${escapeHtml(error.message)}</p>`; return; }
    list.innerHTML = snippets.map(item => `<div class="snippet"><button type="button" data-load="${escapeHtml(item.id)}"><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.language)}</small></button>
      <button type="button" class="icon-button" data-delete="${escapeHtml(item.id)}" aria-label="Delete ${escapeHtml(item.title)}">${icon("trash")}</button></div>`).join("") || `<p class="bench-empty">Nothing saved yet. Write something you like and save it here.</p>`;
  };
  // Saving uses PUT to update code that was saved before, and POST for something new.
  document.getElementById("saveForm").addEventListener("submit", async event => {
    event.preventDefault();
    const button = event.target.querySelector("button");
    button.disabled = true;
    const body = { title: title.value.trim(), language, code: bench.editor.value };
    try {
      if (draft.id) await api(`/api/sandbox/snippets/${draft.id}`, "PUT", body);
      else draft.id = (await api("/api/sandbox/snippets", "POST", body)).snippet.id;
      showToast("Saved.");
      await drawSnippets();
    } catch (error) { showToast(error.message); }
    button.disabled = false;
  });
  list.addEventListener("click", async event => {
    const load = event.target.closest("[data-load]");
    const remove = event.target.closest("[data-delete]");
    if (load) {
      const item = snippets.find(entry => entry.id === load.dataset.load);
      // Older saved code may use the "Code Reading" name, which is JavaScript.
      const target = EXAMPLES[item.language] ? item.language : "JavaScript";
      drafts[target] = { id: item.id, title: item.title, code: item.code };
      if (target === language) render(); else go(`playground/${SLUGS[target]}`);
    }
    if (remove) {
      try {
        await api(`/api/sandbox/snippets/${remove.dataset.delete}`, "DELETE");
        Object.values(drafts).forEach(item => { if (item.id === remove.dataset.delete) item.id = null; });
        showToast("Deleted.");
        await drawSnippets();
      } catch (error) { showToast(error.message); }
    }
  });
  await drawSnippets();
}

/* ==================== 4. Your Town ==================== */

const upgradeCost = building => building.level * 40;

function renderTown(mode, { dropping = -1, focus = "" } = {}) {
  const defense = mode === "defense";
  const modeName = defense ? "Tower Defense" : "Peaceful Builder";
  const buildings = townBuildings(modeName);
  const options = defense ? DEFENSE_BUILDING_OPTIONS : BUILDING_OPTIONS;
  const coins = Number(app.state.currency) || 0;
  const full = buildings.length >= SPOTS.length;
  view.innerHTML = `
    <header class="page-head"><div><h1 tabindex="-1">Oakridge</h1><p>Town level ${townLevel()}, with ${plural(buildings.length, "building")}. ${defense ? "These towers fight for you in Town Defense." : "Your town grows as you learn."}</p></div>
      <nav class="segmented" aria-label="Town"><a href="#/town" ${defense ? "" : 'aria-current="page"'}>Village</a><a href="#/town/defense" ${defense ? 'aria-current="page"' : ""}>Defenses</a></nav></header>
    <section class="town-frame"><div class="town-scroll">${townScene(buildings, { interactive: true, dropping, label: "Your town. Choose a building to upgrade it." })}</div><div class="town-pop" role="dialog" aria-label="Building" hidden></div></section>
    <div class="town-tip"><span>${icon("bulb")}Select a building to upgrade it.</span>${defense ? `<a class="button small" href="#/games/defense">Defend the town</a>` : ""}</div>
    <section class="block"><div class="block-head"><h2>Build something new</h2><p>You have ${coin}<strong>${coins.toLocaleString()}</strong> coins. ${full ? "Every spot is taken, so upgrade what you have." : "A lesson earns 25."}</p></div>
      <div class="shop">${options.map((item, i) => `<button type="button" class="shop-item" data-buy="${i}" ${coins < item.cost || full ? "disabled" : ""} style="--i:${i}"><span class="shop-art">${buildingArt(item.type)}</span><strong>${item.name}</strong><small>${item.description}</small><span class="price">${coin}${item.cost}</span></button>`).join("")}</div></section>`;
  const key = defense ? "defense" : "peaceful";
  const pop = view.querySelector(".town-pop");
  // On a phone the town is wider than the screen, so start in the middle,
  // or at the building that was just built or upgraded.
  const scroller = view.querySelector(".town-scroll");
  const changed = dropping >= 0 && view.querySelector(`[data-building="${dropping}"]`)?.getBoundingClientRect();
  scroller.scrollLeft = changed ? changed.left + changed.width / 2 - scroller.getBoundingClientRect().left - scroller.clientWidth / 2 : (scroller.scrollWidth - scroller.clientWidth) / 2;

  // Saves the town, then draws it again so the change can be seen right away.
  async function spend(cost, change, dropped, message) {
    try {
      await updateState(state => {
        if (state.currency < cost) throw new Error("You need more coins. Finish a lesson to earn some.");
        state.townsByMode[key] = change(buildings.map(item => ({ ...item })));
        state.currency -= cost;
      });
      playSound("build");
      renderTown(mode, { dropping: dropped, focus: `[data-building="${dropped}"]` });
      showToast(message);
    } catch (error) { showToast(error.message); }
  }
  view.querySelector(".shop").addEventListener("click", event => {
    const button = event.target.closest("[data-buy]");
    if (!button) return;
    const item = options[Number(button.dataset.buy)];
    button.disabled = true;
    spend(item.cost, list => [...list, { type: item.type, name: item.name, level: 1 }], buildings.length, `${item.name} was built!`);
    view.querySelector(".town-frame").scrollIntoView({ behavior: calmMotion() ? "auto" : "smooth", block: "center" });
  });
  const openBuilding = index => {
    const building = buildings[index];
    const cost = upgradeCost(building);
    const top = building.level >= MAX_LEVEL;
    pop.hidden = false;
    pop.innerHTML = `<span class="shop-art">${buildingArt(building.type)}</span><div><strong>${building.name}</strong><small>Level ${building.level} of ${MAX_LEVEL}</small>
      ${top ? `<p>Fully upgraded.</p>` : `<button type="button" class="button small" data-upgrade ${coins < cost ? "disabled" : ""}>Upgrade for ${cost} coins</button>`}</div><button type="button" class="icon-button" data-close aria-label="Close">${icon("close")}</button>`;
    const close = () => { pop.hidden = true; view.querySelector(`[data-building="${index}"]`)?.focus({ preventScroll: true }); };
    pop.querySelector("[data-close]").addEventListener("click", close);
    pop.onkeydown = event => { if (event.key === "Escape") close(); };
    pop.querySelector("[data-upgrade]")?.addEventListener("click", event => {
      event.currentTarget.disabled = true;
      spend(cost, list => list.map((item, i) => (i === index ? { ...item, level: item.level + 1 } : item)), index, `${building.name} is now level ${building.level + 1}!`);
    });
    pop.querySelector("[data-upgrade]:not(:disabled), [data-close]").focus({ preventScroll: true });
  };
  const scene = view.querySelector(".town-scene");
  scene.addEventListener("click", event => { const lot = event.target.closest("[data-building]"); if (lot) openBuilding(Number(lot.dataset.building)); });
  scene.addEventListener("keydown", event => { const lot = event.target.closest("[data-building]"); if (lot && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); openBuilding(Number(lot.dataset.building)); } });
  if (focus) view.querySelector(focus)?.focus({ preventScroll: true });
}

/* ==================== 5. Achievements, Community, and Settings ==================== */

function renderAchievements() {
  const lessons = totalLessonsDone();
  const longest = Math.max(...LANGUAGES.map(lessonsDone));
  // Each badge is: picture, color, title, description, how many now, and how many are needed.
  const badges = [
    ["book", "blue", "First Steps", "Complete your first lesson.", lessons, 1],
    ["search", "sun", "Curious Coder", "Complete five lessons.", lessons, 5],
    ["flame", "coral", "On a Roll", "Complete ten lessons.", lessons, 10],
    ["map", "grass", "Path Finder", "Complete all eight lessons in a path.", longest, 8],
    ["hammer", "plum", "Maker", "Finish a guided project.", projectsDone(), 1],
    ["game", "blue", "Game On", "Clear a coding game.", gamesDone(), 1],
    ["code", "coral", "Puzzle Pro", "Clear all four coding games.", gamesDone(), GAME_IDS.length],
    ["town", "grass", "Town Builder", "Have four buildings in your village.", townBuildings("Peaceful Builder").length, 4],
    ["shield", "plum", "Town Defender", "Win a round of Town Defense.", app.state.challengeCompletions.defense ? 1 : 0, 1],
    ["refresh", "sun", "Good Memory", "Finish three daily reviews.", Number(app.state.review.count) || 0, 3],
    ["sun", "coral", "Three in a Row", "Learn three days in a row.", Math.max(Number(app.state.bestStreak) || 0, Number(app.state.streak) || 0), 3],
    ["medal", "blue", "Graduate", "Complete all 40 lessons.", lessons, 40]
  ];
  const earned = badges.filter(([, , , , now, goal]) => now >= goal).length;
  view.innerHTML = `
    <header class="page-head"><div><h1 tabindex="-1">Achievements</h1><p>Badges for what you learned and made, never for time spent clicking.</p></div><span class="count-pill">${earned} of ${badges.length} earned</span></header>
    <div class="badge-grid">${badges.map(([picture, color, title, text, now, goal], i) => {
      const done = now >= goal;
      return `<article class="badge-card is-${color} ${done ? "is-earned" : ""}" style="--i:${i}"><span class="badge-medal">${icon(picture)}</span><h2>${title}</h2><p>${text}</p>${done ? `<span class="done-pill">${icon("check")}Earned</span>` : `<div class="bar"><span style="--fill:${now / goal}"></span></div><small>${now} of ${goal}</small>`}</article>`;
    }).join("")}</div>`;
}

async function renderCommunity() {
  const head = count => `<header class="page-head"><div><h1 tabindex="-1">Community</h1><p>Learning is easier with friends.</p></div>${count === undefined ? "" : `<span class="count-pill">${plural(count, "friend")}</span>`}</header>`;
  if (!app.hasAccounts) {
    view.innerHTML = `${head()}<section class="empty-card">${icon("users")}<h2>Friends are not available on this version</h2><p>Friends need the full CodeUp server. Everything else works here, and your progress is saved in this browser.</p><a class="button" href="#/learn">Keep learning</a></section>`;
    return;
  }
  if (app.guest) {
    view.innerHTML = `${head()}<section class="empty-card">${icon("users")}<h2>Create an account to add friends</h2><p>Your progress as a guest comes with you, so you will not lose anything.</p><button type="button" class="button" data-open-account>Create a free account</button></section>`;
    return;
  }
  if (!view.querySelector(".community")) view.innerHTML = `${head()}<div class="community"><p class="bench-empty">Loading friends...</p></div>`;
  let result;
  try { result = await api("/api/friends"); }
  catch (error) {
    view.innerHTML = `${head()}<section class="empty-card"><h2>Friends could not be loaded</h2><p>${escapeHtml(error.message)}</p><button type="button" class="button" id="retryFriends">Try again</button></section>`;
    document.getElementById("retryFriends").addEventListener("click", renderCommunity);
    return;
  }
  if (!window.location.hash.startsWith("#/community")) return; // The learner has already moved on.
  app.waitingRequests = result.incoming.length;
  updateNotifications();
  // escapeHtml stops names from being treated as code.
  const row = (person, buttons) => `<div class="friend"><span class="friend-avatar">${escapeHtml(person.name.slice(0, 2).toUpperCase())}</span><div><strong>${escapeHtml(person.name)}</strong><small>@${escapeHtml(person.username)}</small></div>${buttons}</div>`;
  view.innerHTML = `${head(result.friends.length)}<div class="community">
    <form class="add-friend" id="addFriendForm"><label for="friendUsername">Add a friend by username</label><div><input id="friendUsername" type="text" pattern="[A-Za-z0-9_]{3,20}" title="3 to 20 letters, numbers, or underscores" placeholder="friend_username" autocomplete="off" required><button class="button" type="submit">Send request</button></div></form>
    ${result.incoming.length ? `<section><h2>Requests for you</h2>${result.incoming.map(item => row(item, `<button type="button" class="button small" data-answer="accepted" data-id="${escapeHtml(item.id)}">Accept</button><button type="button" class="button small ghost" data-answer="rejected" data-id="${escapeHtml(item.id)}">Decline</button>`)).join("")}</section>` : ""}
    <section><h2>Your friends</h2>${result.friends.map(item => row(item, `<button type="button" class="quiet-button" data-remove="${escapeHtml(item.id)}">Remove</button>`)).join("") || `<p class="bench-empty">No friends yet. Ask a classmate for their CodeUp username.</p>`}</section>
    ${result.outgoing.length ? `<section><h2>Sent requests</h2>${result.outgoing.map(item => `<div class="friend"><div><strong>@${escapeHtml(item.username)}</strong></div><small>Waiting for an answer</small></div>`).join("")}</section>` : ""}</div>`;
  const act = async (request, message) => { try { await request(); await renderCommunity(); showToast(message); } catch (error) { showToast(error.message); } };
  document.getElementById("addFriendForm").addEventListener("submit", event => {
    event.preventDefault();
    const username = document.getElementById("friendUsername").value.trim();
    act(() => api("/api/friend-requests", "POST", { username }), `Request sent to @${username}.`);
  });
  view.querySelectorAll("[data-answer]").forEach(button => button.addEventListener("click", () => act(() => api(`/api/friend-requests/${button.dataset.id}/respond`, "POST", { status: button.dataset.answer }), button.dataset.answer === "accepted" ? "You are now friends!" : "Request declined.")));
  view.querySelectorAll("[data-remove]").forEach(button => button.addEventListener("click", () => act(() => api(`/api/friends/${button.dataset.remove}`, "DELETE"), "Friend removed.")));
}

function renderSettings() {
  const person = profile();
  const { settings } = app.state;
  const toggle = (id, title, text, on) => `<label class="switch-row" for="${id}"><span><strong>${title}</strong><small>${text}</small></span><input id="${id}" type="checkbox" role="switch" ${on ? "checked" : ""}></label>`;
  view.innerHTML = `
    <header class="page-head"><div><h1 tabindex="-1">Settings</h1><p>${app.user ? "Your account and preferences." : "You are learning as a guest. Your progress is saved in this browser."}</p></div>${app.user || !app.hasAccounts ? "" : `<button type="button" class="button" data-open-account>Create an account</button>`}</header>
    <form class="settings" id="settingsForm">
      <section><h2>Profile</h2>
        <label>Display name<input id="settingsName" type="text" maxlength="24" value="${escapeHtml(person.name)}" required></label>
        ${app.user ? `<label>Username<input id="settingsUsername" type="text" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" title="3 to 20 letters, numbers, or underscores" value="${escapeHtml(person.username)}" required></label>` : ""}
        <label>Learning goal<select id="settingsGoal">${LANGUAGES.map(language => `<option ${person.goal === language ? "selected" : ""}>${escapeHtml(language)}</option>`).join("")}</select></label></section>
      <section><h2>Preferences</h2>
        ${toggle("settingsDark", "Dark theme", "Night falls on Oakridge, and the windows light up.", settings.theme === "dark")}
        ${toggle("settingsAudio", "Sound effects", "Short sounds for answers and rewards.", settings.audio !== false)}
        ${toggle("settingsMotion", "Reduce motion", "Turns off animations and confetti.", settings.reducedMotion)}
        ${toggle("settingsNotifications", "Notifications", "Shows a dot when a friend request is waiting.", settings.notifications !== false)}</section>
      <div class="settings-actions"><button class="button" type="submit">Save changes</button>${app.user ? `<button class="button ghost" id="logoutButton" type="button">Sign out</button>` : ""}</div>
    </form>`;
  document.getElementById("settingsForm").addEventListener("submit", async event => {
    event.preventDefault();
    const button = event.target.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      const { user } = await api("/api/profile", "PUT", { name: document.getElementById("settingsName").value.trim(), username: document.getElementById("settingsUsername")?.value.trim() || "guest", goal: document.getElementById("settingsGoal").value });
      if (user) app.user = user;
      await updateState(state => {
        Object.assign(state.settings, {
          theme: document.getElementById("settingsDark").checked ? "dark" : "light", audio: document.getElementById("settingsAudio").checked,
          reducedMotion: document.getElementById("settingsMotion").checked, notifications: document.getElementById("settingsNotifications").checked
        });
      });
      showToast("Settings saved.");
    } catch (error) { showToast(error.message); }
    button.disabled = false;
  });
  document.getElementById("logoutButton")?.addEventListener("click", async event => {
    event.currentTarget.disabled = true;
    try {
      await api("/api/auth/logout", "POST");
      // Unfinished projects belong to this person, not the next one here.
      Object.keys(localStorage).filter(key => key.startsWith("codeup-project-")).forEach(key => localStorage.removeItem(key));
      window.location.hash = "#/home";
      window.location.reload(); // A fresh page forgets this person's details.
    } catch (error) { showToast(error.message); document.getElementById("logoutButton").disabled = false; }
  });
}

/* ==================== 6. Moving between pages, and start-up ==================== */

/*
  Every page has its own address after the #, such as #/learn/python/2. That makes
  the browser's Back button, bookmarks, and shared links work.
*/
const PAGES = {
  home: { menu: "Home", title: "Home", draw: renderHome },
  learn: { menu: "Learn", title: "Learn", draw: (slug, number) => (number ? renderLesson(view, slug, number) : renderLearn(view, slug)), focused: parts => Boolean(parts[1]) },
  projects: { menu: "Projects", title: "Projects", draw: slug => (slug ? renderProject(view, slug) : renderProjects(view)) },
  playground: { menu: "Playground", title: "Playground", draw: renderPlayground },
  games: { menu: "Coding Games", title: "Coding games", draw: id => (id === "defense" ? renderDefense(view) : id ? renderGame(view, id) : renderGames(view)), focused: parts => Boolean(parts[0]) },
  review: { menu: "Learn", title: "Daily review", draw: () => renderReview(view), focused: () => true },
  town: { menu: "Your Town", title: "Your town", draw: mode => renderTown(mode === "defense" ? "defense" : "peaceful") },
  achievements: { menu: "Achievements", title: "Achievements", draw: renderAchievements },
  community: { menu: "Friends", title: "Community", draw: renderCommunity },
  settings: { menu: "Settings", title: "Settings", draw: renderSettings }
};
const go = address => { window.location.hash = `#/${address}`; };

function draw() {
  const [name, ...parts] = window.location.hash.replace(/^#\/?/, "").split("?")[0].split("/").filter(Boolean);
  const page = PAGES[name] || PAGES.home;
  document.body.classList.toggle("is-focused", Boolean(page.focused?.(parts)));
  document.title = `${page.title} | CodeUp`;
  // aria-current tells screen readers which page is open.
  document.querySelectorAll("[data-page]").forEach(item => {
    const active = item.dataset.page === page.menu;
    item.classList.toggle("active", active);
    if (active) item.setAttribute("aria-current", "page"); else item.removeAttribute("aria-current");
  });
  document.querySelectorAll(".nav-group").forEach(group => group.classList.toggle("has-active-child", Boolean(group.querySelector(".active"))));
  if (phone.matches) resetGroups();
  view.dataset.page = name || "home";
  page.draw(...parts);
  // Rows of tabs scroll sideways on a phone, so bring the open one into view.
  view.querySelectorAll(".path-tabs, .segmented").forEach(row => {
    const open = row.querySelector("[aria-current]");
    if (open) row.scrollLeft = open.offsetLeft - row.offsetLeft - 20;
  });
  window.scrollTo(0, 0);
}

// Changes page with a short cross-fade where the browser supports it.
function render() {
  const finish = () => { draw(); view.querySelector("h1[tabindex]")?.focus({ preventScroll: true }); };
  if (!document.startViewTransition || calmMotion() || document.hidden) { finish(); return; }
  const transition = document.startViewTransition(finish);
  // A quick second click skips the first animation, which is fine.
  transition.ready.catch(() => {});
  transition.finished.catch(() => {});
}
window.addEventListener("hashchange", render);
document.querySelectorAll("[data-page]").forEach(item => item.addEventListener("click", () => {
  const address = Object.keys(PAGES).find(key => PAGES[key].menu === item.dataset.page);
  if (window.location.hash === `#/${address}`) render(); else go(address);
}));
document.querySelector(".skip-link").addEventListener("click", event => { event.preventDefault(); document.getElementById("mainContent").focus(); });

/*
  Start-up: asks the server who is signed in, then loads their progress.
  With no account, or no server, everything carries on in guest mode.
*/
async function start() {
  try { app.user = (await api("/api/auth/me")).user || null; }
  catch { app.user = null; app.hasAccounts = false; } // Static hosts such as GitHub Pages have no server.
  app.guest = !app.user;
  document.getElementById("signUpButton").hidden = !app.guest || !app.hasAccounts;
  try { await loadState(); }
  catch (error) {
    // Stop here. Carrying on with empty progress could overwrite what is saved.
    view.innerHTML = `<section class="empty-card"><h1>Your progress could not be loaded</h1><p>${escapeHtml(error.message)}</p><button type="button" class="button" id="retryStart">Try again</button></section>`;
    document.getElementById("retryStart").addEventListener("click", () => window.location.reload());
    document.body.classList.add("is-ready");
    return;
  }
  updateFrame();
  draw();
  document.body.classList.add("is-ready");
  checkForFriendRequests();
}
start();
