/*
  games.js: practice that feels like play.
    1. The Coding Games page
    2. A game: five questions and three hearts
    3. The Daily Review, made from finished lessons
    4. Town Defense, where correct answers protect the town from bugs
*/
import { gameQuestions, lessonCatalog } from "./curriculum-data.js";
import { createPlayer, drawQuestion, celebrate, shuffle } from "./player.js";
import { escapeHtml, icon, playSound, replay } from "./ui.js";
import { townScene } from "./town-art.js";
import { app, LANGUAGES, GAME_IDS, gamesDone, completeGame, reviewQuestions, finishReview, reviewedToday, totalLessonsDone, townBuildings } from "./state.js";

const GAMES = {
  predict: { title: "Predict the Output", text: "Run the program in your head and say what it prints.", icon: "eye", color: "blue" },
  bug: { title: "Find the Bug", text: "Something is wrong. Click the line that causes it.", icon: "bug", color: "coral" },
  logic: { title: "Logic Check", text: "True or false? Work out each condition.", icon: "code", color: "plum" },
  sequence: { title: "Sequence Puzzle", text: "Build a working program from scrambled lines.", icon: "list", color: "grass" }
};
const ROUNDS = 5;
const HEARTS = 3;

/* ==================== 1. The games page ==================== */

export function renderGames(view) {
  const ready = totalLessonsDone() > 0;
  view.innerHTML = `
    <header class="page-head"><div><h1 tabindex="-1">Coding games</h1><p>Short rounds that train the way coders think. The questions change each time you play.</p></div><span class="count-pill">${gamesDone()} of ${GAME_IDS.length} cleared</span></header>
    <a class="defense-card" href="#/games/defense"><div class="defense-art">${townScene(townBuildings("Tower Defense"))}</div>
      <div class="defense-copy"><h2>Town Defense</h2><p>Bugs are marching on Oakridge. Every correct answer fires your towers.</p><span class="button">${app.state.challengeCompletions.defense ? "Defend again" : "Defend the town"}</span></div></a>
    <div class="game-grid">${GAME_IDS.map((id, i) => `
      <a class="game-card is-${GAMES[id].color}" href="#/games/${id}" style="--i:${i}"><span class="game-icon">${icon(GAMES[id].icon)}</span><strong>${GAMES[id].title}</strong><p>${GAMES[id].text}</p>
        ${app.state.challengeCompletions[id] ? `<span class="done-pill">${icon("check")}Cleared</span>` : `<span class="reward-pill">+25 XP, +5 coins</span>`}</a>`).join("")}</div>
    <a class="project-strip" href="${ready ? "#/review" : "#/learn"}">${icon("refresh")}<span><strong>Daily review</strong><small>${!ready ? "Finish one lesson to unlock your review." : reviewedToday() ? "Done for today. You can practice again if you like." : "Five questions from lessons you have finished."}</small></span>${icon("right")}</a>`;
}

/* ==================== 2. A game ==================== */

/*
  Asks questions one after another. "onEnd" gets the list of answers and how many
  hearts are left. Without hearts, a round never ends early.
*/
function playRounds(view, { title, exit, questions, hearts = 0, onEnd }) {
  const player = createPlayer(view, { title, exit, total: questions.length, hearts });
  const answers = [];
  let left = hearts;
  if (hearts) player.hearts(left);
  const ask = () => {
    const question = questions[answers.length];
    player.progress(answers.length);
    player.show("<div data-question></div>");
    const drawn = drawQuestion(player.body.querySelector("[data-question]"), question, ready => player.enable(ready));
    player.action("Check answer", () => {
      const correct = drawn.check();
      drawn.lock();
      answers.push({ id: question.id, correct });
      playSound(correct ? "correct" : "wrong");
      if (!correct && hearts) { left -= 1; player.hearts(left); }
      if (!correct) replay(player.body, "shake");
      player.feedback(correct ? "correct" : "wrong", correct ? "Correct!" : "Not this time", question.why);
      player.progress(answers.length);
      const over = answers.length === questions.length || (hearts && left === 0);
      player.action(over ? "See my result" : "Next question", over ? () => onEnd(answers, left, player) : ask, { focus: true });
    }, { disabled: true });
  };
  ask();
}

export function renderGame(view, id) {
  const game = GAMES[id];
  if (!game) { window.location.replace("#/games"); return; }
  const questions = shuffle(gameQuestions[id]).slice(0, ROUNDS).map(question => ({ ...question, kind: id }));
  playRounds(view, {
    title: game.title, exit: "#/games", questions, hearts: HEARTS,
    onEnd: async (answers, left, player) => {
      const score = answers.filter(answer => answer.correct).length;
      const won = left > 0;
      let reward = null;
      try { if (won) reward = await completeGame(id); }
      catch (error) { player.feedback("wrong", "You cleared it, but it could not be saved", error.message); return; }
      celebrate(view, {
        happy: won, reward,
        title: won ? (score === answers.length ? "Perfect round!" : "Game cleared!") : "Out of hearts",
        text: `You answered ${score} of ${answers.length} correctly.${won ? "" : " Every wrong answer showed you why, so the next round will be easier."}`,
        actions: [{ label: "Play again", href: `#/games/${id}?again=${Date.now()}`, primary: true }, { label: "All games", href: "#/games" }]
      });
    }
  });
}

/* ==================== 3. Daily review ==================== */

export function renderReview(view) {
  const questions = reviewQuestions();
  if (!questions.length) { window.location.replace("#/learn"); return; }
  playRounds(view, {
    title: "Daily review", exit: "#/home", questions,
    onEnd: async (answers, left, player) => {
      const score = answers.filter(answer => answer.correct).length;
      try {
        const reward = await finishReview(answers);
        celebrate(view, {
          reward, title: score === answers.length ? "You remembered everything!" : "Review done!",
          text: score === answers.length ? "Coming back to old lessons is how they stick." : `You remembered ${score} of ${answers.length}. The ones you missed will come back sooner.`,
          actions: [{ label: "Back home", href: "#/home", primary: true }, { label: "Keep learning", href: "#/learn" }]
        });
      } catch (error) { player.feedback("wrong", "Your review could not be saved", error.message); }
    }
  });
}

/* ==================== 4. Town Defense ==================== */

const BUG_ART = `<svg viewBox="-30 -34 60 48" aria-hidden="true"><path d="M-16 6l-8 6M0 8v7M16 6l8 6M-14 -20l-7 -9M10 -22l5 -9" stroke="#16243d" stroke-width="3" stroke-linecap="round"/><ellipse cx="0" cy="-5" rx="23" ry="17" fill="var(--bug,#ff6a4d)"/><path d="M0 -22a23 17 0 0 1 0 34a34 34 0 0 0 0 -34z" fill="#0a1a3a" opacity=".16"/><circle cx="-13" cy="-8" r="5.5" fill="#fff"/><circle cx="-14.5" cy="-8" r="2.5" fill="#16243d"/><circle cx="-1" cy="-9" r="5.5" fill="#fff"/><circle cx="-2.5" cy="-9" r="2.5" fill="#16243d"/><path d="M-12 2q5 3 9 0" stroke="#16243d" stroke-width="2" fill="none"/></svg>`;

/*
  The game goes one question at a time, with no clock, so there is time to think.
  A correct answer damages the bug in front. A wrong answer lets it take a step.
*/
export function renderDefense(view) {
  const buildings = townBuildings("Tower Defense");
  const power = type => buildings.filter(item => item.type === type).reduce((sum, item) => sum + item.level, 0);
  const damage = 1 + Math.min(2, power("cannon-tower"));
  const steps = 3 + Math.min(3, power("stone-wall"));
  const maxHealth = 3 + Math.min(3, Math.max(0, power("archer-tower") - 1));
  const bugs = [1, 1, 2, 2, 3].map((health, i) => ({ health, full: health, color: ["#ff6a4d", "#8a5cf0", "#ff9f1c", "#e0457b", "#d62839"][i] }));

  // Mixes the game questions with questions from finished lessons.
  const fromLessons = LANGUAGES.flatMap(language => lessonCatalog[language].lessons.slice(0, app.state.progress[language] || 0).map(lesson => ({ ...lesson, language })));
  const pool = () => shuffle([...gameQuestions.predict.map(item => ({ ...item, kind: "predict" })), ...gameQuestions.logic.map(item => ({ ...item, kind: "logic" })), ...shuffle(fromLessons).slice(0, 12)]);
  let questions = pool();
  let health = maxHealth;
  let current = 0;
  let distance = steps;
  let score = 0;

  const player = createPlayer(view, { title: "Town Defense", exit: "#/games", total: bugs.length, hearts: maxHealth });
  player.body.insertAdjacentHTML("beforebegin", `<div class="battle">${townScene(buildings)}<div class="battle-bug"><span class="battle-health"></span>${BUG_ART}</div><div class="battle-shot"></div><p class="battle-note" role="status"></p></div>`);
  const battle = view.querySelector(".battle");
  const bugBox = view.querySelector(".battle-bug");
  const note = view.querySelector(".battle-note");
  const drawBug = () => {
    const bug = bugs[current];
    bugBox.style.setProperty("--bug", bug.color);
    bugBox.style.setProperty("--path", distance / steps);
    bugBox.querySelector(".battle-health").innerHTML = Array.from({ length: bug.full }, (_, i) => `<i class="${i < bug.health ? "is-full" : ""}"></i>`).join("");
    note.textContent = `Bug ${current + 1} of ${bugs.length}. ${distance} step${distance === 1 ? "" : "s"} from the town.`;
  };

  function ask() {
    if (!questions.length) questions = pool();
    const question = questions.pop();
    player.show("<div data-question></div>");
    drawBug();
    const drawn = drawQuestion(player.body.querySelector("[data-question]"), question, ready => player.enable(ready));
    player.action("Fire!", () => {
      const correct = drawn.check();
      drawn.lock();
      playSound(correct ? "correct" : "wrong");
      const bug = bugs[current];
      let title;
      if (correct) {
        score += 1;
        bug.health = Math.max(0, bug.health - damage);
        replay(battle, "is-firing");
        title = bug.health ? `A hit! ${bug.health} more to go.` : "Bug squashed!";
        drawBug();
        if (!bug.health) { bugBox.classList.add("is-beaten"); current += 1; distance = steps; player.progress(current); }
      } else {
        distance -= 1;
        title = "The bug takes a step";
        drawBug();
        if (distance === 0) { health -= 1; player.hearts(health); title = "The bug reached the town!"; replay(battle, "shake"); distance = steps; }
      }
      player.feedback(correct ? "correct" : "wrong", title, question.why);
      const over = current === bugs.length || health === 0;
      player.action(over ? "See my result" : "Next question", over ? end : () => { bugBox.classList.remove("is-beaten"); ask(); }, { focus: true });
    }, { disabled: true });
  }

  async function end() {
    const won = health > 0;
    let reward = null;
    try { if (won) reward = await completeGame("defense", 40, 15); }
    catch (error) { player.feedback("wrong", "You won, but it could not be saved", error.message); return; }
    celebrate(view, {
      happy: won, reward, title: won ? "Oakridge is safe!" : "The bugs got through",
      text: won ? `You squashed all ${bugs.length} bugs with ${score} correct answers.` : "Walls slow the bugs down and cannons hit harder. Build a few, then try again.",
      actions: [{ label: "Defend again", href: `#/games/defense?again=${Date.now()}`, primary: true }, { label: "Build defenses", href: "#/town/defense" }, { label: "All games", href: "#/games" }]
    });
  }
  player.progress(0);
  player.hearts(health);
  ask();
}
