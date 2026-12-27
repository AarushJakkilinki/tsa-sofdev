/*
  player.js: the full-screen view for lessons, games, and reviews.
  It draws the progress bar, the questions, the answer bar at the bottom, and the
  celebration at the end.
*/
import { escapeHtml, icon, coin, codeBlock, colorCode, confetti, countTo, playSound, replay } from "./ui.js";
import { XP_PER_LEVEL, app } from "./state.js";

export function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/*
  Creates the empty view. "exit" is the address that the X button goes to.
*/
export function createPlayer(view, { title, exit, total, hearts = 0 }) {
  view.innerHTML = `
    <section class="player">
      <header class="player-top">
        <a class="icon-button" href="${exit}" aria-label="Close and go back">${icon("close")}</a>
        <div class="player-progress" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="${total}">${Array.from({ length: total }, () => "<span><i></i></span>").join("")}</div>
        ${hearts ? `<div class="player-hearts" role="img"></div>` : ""}
      </header>
      <h1 class="player-title" tabindex="-1">${escapeHtml(title)}</h1>
      <div class="player-body"></div>
      <footer class="player-footer"><div class="player-feedback" role="status" aria-live="polite"></div>
        <div class="player-buttons"><button type="button" class="button ghost" data-player="back" hidden>Back</button><button type="button" class="button" data-player="next">Continue</button></div></footer>
    </section>`;
  const body = view.querySelector(".player-body");
  const footer = view.querySelector(".player-footer");
  const feedback = view.querySelector(".player-feedback");
  const next = view.querySelector('[data-player="next"]');
  const back = view.querySelector('[data-player="back"]');
  const player = {
    view, body,
    progress(done) {
      view.querySelectorAll(".player-progress span").forEach((bar, index) => { bar.classList.toggle("is-done", index < done); bar.classList.toggle("is-now", index === done); });
      view.querySelector(".player-progress").setAttribute("aria-valuenow", done);
    },
    hearts(left) {
      const row = view.querySelector(".player-hearts");
      row.innerHTML = Array.from({ length: hearts }, (_, i) => `<span class="${i < left ? "" : "is-lost"}">${icon("heart")}</span>`).join("");
      row.setAttribute("aria-label", `${left} of ${hearts} hearts left`);
    },
    // Swaps in new content with a small slide.
    show(html) {
      body.innerHTML = html;
      replay(body, "slide-in");
      player.clearFeedback();
      window.scrollTo({ top: 0 });
    },
    action(label, onClick, { disabled = false, focus = false } = {}) {
      next.textContent = label;
      next.disabled = disabled;
      next.onclick = onClick;
      if (focus) next.focus({ preventScroll: true });
    },
    enable(on) { next.disabled = !on; },
    back(onClick) { back.hidden = !onClick; back.onclick = onClick || null; },
    feedback(kind, title, text = "") {
      footer.className = `player-footer is-${kind}`;
      feedback.innerHTML = `${icon(kind === "correct" ? "check" : "bulb")}<div><strong>${escapeHtml(title)}</strong>${text ? `<p>${escapeHtml(text)}</p>` : ""}</div>`;
    },
    clearFeedback() { footer.className = "player-footer"; feedback.innerHTML = ""; }
  };
  view.querySelector(".player-title").focus({ preventScroll: true });
  return player;
}

/*
  Draws one question and returns { check, lock }.
    check()  answers true or false for what is chosen right now
    lock()   stops changes and shows the right answer
  "onReady" is called with true when there is an answer to check.
*/
export function drawQuestion(box, question, onReady) {
  const language = question.language || "JavaScript";
  if (question.kind === "bug") {
    let chosen = 0;
    box.innerHTML = `<h2>Which line has the bug?</h2><p class="question-goal">${escapeHtml(question.goal)}</p>
      <div class="line-picker" role="group" aria-label="Lines of code">${question.code.split("\n").map((line, i) => `<button type="button" aria-pressed="false" data-line="${i + 1}"><span>${i + 1}</span><code>${colorCode(line, language) || " "}</code></button>`).join("")}</div>`;
    const lines = [...box.querySelectorAll("[data-line]")];
    lines.forEach(line => line.addEventListener("click", () => {
      chosen = Number(line.dataset.line);
      lines.forEach(item => item.setAttribute("aria-pressed", String(item === line)));
      playSound("tap");
      onReady(true);
    }));
    return {
      check: () => chosen === question.line,
      lock: () => lines.forEach(line => { line.disabled = true; const number = Number(line.dataset.line); line.classList.toggle("is-right", number === question.line); line.classList.toggle("is-wrong", number === chosen && number !== question.line); })
    };
  }
  if (question.kind === "sequence") {
    const pieces = shuffle(question.lines.map((text, id) => ({ text, id })));
    let picked = [];
    let locked = false;
    box.innerHTML = `<h2>Put the lines in order</h2><p class="question-goal">${escapeHtml(question.goal)}</p><div class="build-area" aria-label="Your program"></div><div class="piece-bank" aria-label="Lines to use"></div>`;
    const area = box.querySelector(".build-area");
    const bank = box.querySelector(".piece-bank");
    const piece = (item, label) => `<button type="button" class="piece" data-piece="${item.id}" aria-label="${label}: ${escapeHtml(item.text)}"><code>${colorCode(item.text, language)}</code></button>`;
    const draw = focusId => {
      area.innerHTML = picked.map(item => piece(item, "Remove")).join("") || `<p class="bench-empty">Tap the lines below in the right order.</p>`;
      bank.innerHTML = pieces.filter(item => !picked.includes(item)).map(item => piece(item, "Add")).join("");
      if (focusId !== undefined) (bank.querySelector("button") || area.querySelector("button"))?.focus({ preventScroll: true });
      onReady(picked.length === pieces.length);
    };
    box.addEventListener("click", event => {
      const button = event.target.closest("[data-piece]");
      if (!button || locked) return;
      const item = pieces.find(entry => entry.id === Number(button.dataset.piece));
      picked = picked.includes(item) ? picked.filter(entry => entry !== item) : [...picked, item];
      playSound("tap");
      draw(item.id);
    });
    draw();
    return {
      // Two lines with the same text can be swapped, so compare the text.
      check: () => picked.every((item, i) => item.text === question.lines[i]),
      lock: () => {
        locked = true;
        [...area.children].forEach((element, i) => { element.disabled = true; element.classList.add(picked[i].text === question.lines[i] ? "is-right" : "is-wrong"); });
      }
    };
  }
  // Multiple choice, and true or false. True or false always keeps its order.
  let chosen = null;
  const choices = question.choices.map((text, index) => ({ text, index }));
  const shown = question.choices.length === 2 ? choices : shuffle(choices);
  const heading = question.question || (question.kind === "logic" ? "Is the last line true or false?" : "What does this print?");
  box.innerHTML = `<h2>${escapeHtml(heading)}</h2>${question.code ? codeBlock(question.code, language) : ""}
    <div class="choices" role="group" aria-label="Answers">${shown.map(({ text, index }, i) => `<button type="button" class="choice" aria-pressed="false" data-choice="${index}" style="--i:${i}"><span>${"ABCD"[i]}</span>${escapeHtml(text)}</button>`).join("")}</div>`;
  const buttons = [...box.querySelectorAll("[data-choice]")];
  buttons.forEach(button => button.addEventListener("click", () => {
    chosen = Number(button.dataset.choice);
    buttons.forEach(item => { item.setAttribute("aria-pressed", String(item === button)); item.classList.remove("is-wrong"); });
    playSound("tap");
    onReady(true);
  }));
  return {
    check: () => chosen === question.answer,
    // A wrong answer in a lesson can be tried again, so it is marked without locking.
    markWrong: () => { const button = buttons.find(item => Number(item.dataset.choice) === chosen); button.classList.add("is-wrong"); button.setAttribute("aria-pressed", "false"); replay(button, "shake"); chosen = null; },
    lock: () => buttons.forEach(button => { button.disabled = true; const index = Number(button.dataset.choice); button.classList.toggle("is-right", index === question.answer); button.classList.toggle("is-wrong", index === chosen && index !== question.answer); })
  };
}

/*
  Shows the end screen with the rewards counting up.
  "actions" is a list of { label, href, primary }.
*/
export function celebrate(view, { title, text, reward, actions, happy = true, picture = "" }) {
  const level = reward?.levelUp;
  const inLevel = (Number(app.state.xp) || 0) % XP_PER_LEVEL;
  view.innerHTML = `
    <section class="finish">
      <div class="finish-badge ${happy ? "" : "is-calm"}">${picture || icon(happy ? "star" : "refresh")}</div>
      <h1 tabindex="-1">${escapeHtml(title)}</h1><p>${escapeHtml(text)}</p>
      ${reward && (reward.xp || reward.coins) ? `<div class="finish-rewards"><div><strong>+<span data-count="${reward.xp}">0</span></strong><span>XP</span></div><div><strong>+<span data-count="${reward.coins}">0</span></strong><span>${coin}coins</span></div></div>
        <div class="finish-level"><div class="bar"><span style="--fill:${inLevel / XP_PER_LEVEL}"></span></div><small>${inLevel} of ${XP_PER_LEVEL} XP to the next level</small></div>` : ""}
      ${level ? `<p class="level-up">${icon("medal")}You reached level ${level.level}: ${escapeHtml(level.name)}!</p>` : ""}
      <div class="finish-actions">${actions.map(item => `<a class="button ${item.primary ? "" : "ghost"}" href="${item.href}">${escapeHtml(item.label)}</a>`).join("")}</div>
    </section>`;
  view.querySelectorAll("[data-count]").forEach(element => countTo(element, Number(element.dataset.count)));
  if (happy) { confetti(); playSound("finish"); }
  view.querySelector("h1").focus({ preventScroll: true });
}
