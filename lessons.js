/*
  lessons.js: the learning pages.
    1. The Learn page, with its road of lessons
    2. The lesson itself: Learn, Try it, Quick check, Your turn
    3. The guided projects
*/
import { lessonCatalog } from "./curriculum-data.js";
import { runCode } from "./sandbox-engines.js";
import { createWorkbench } from "./sandbox-runner.js";
import { createPlayer, drawQuestion, celebrate } from "./player.js";
import { escapeHtml, icon, codeBlock, playSound, showToast, confetti } from "./ui.js";
import { app, LANGUAGES, lessonsDone, completeLesson, completeProject, rememberMiss, profile } from "./state.js";

// The short names used in web addresses, such as #/learn/python/2.
export const SLUGS = { JavaScript: "javascript", "HTML & CSS": "html-css", Python: "python", SQL: "sql", "Code Reading": "code-reading" };
export const languageFromSlug = slug => LANGUAGES.find(language => SLUGS[language] === slug);
export const lessonLink = (language, index) => `#/learn/${SLUGS[language]}/${index + 1}`;
export const pathBadge = language => `<span class="path-badge is-${SLUGS[language]}">${escapeHtml(lessonCatalog[language].icon)}</span>`;

/* ==================== 1. The Learn page ==================== */

// The road has two rows of four stops and turns around at the right side.
const STOPS = [[12.5, 23], [37.5, 23], [62.5, 23], [87.5, 23], [87.5, 73], [62.5, 73], [37.5, 73], [12.5, 73]];
const ROAD = "M-20 97H875a105 105 0 0 1 0 210H-20";
// How far along the road each stop is, out of 100.
const roadShare = stop => (stop > 7 ? 100 : (stop < 4 ? 145 + stop * 250 : 1225 + (stop - 4) * 250) / 21.2);

export function renderLearn(view, slug) {
  const language = languageFromSlug(slug) || profile().goal;
  const course = lessonCatalog[language];
  const done = lessonsDone(language);
  const total = course.lessons.length;
  view.innerHTML = `
    <header class="page-head"><div><h1 tabindex="-1">Learn</h1><p>Follow the road. Every stop teaches one idea, and you write real code at each one.</p></div></header>
    <nav class="path-tabs" aria-label="Learning paths">${LANGUAGES.map(item => `
      <a href="#/learn/${SLUGS[item]}" class="path-tab is-${SLUGS[item]}" ${item === language ? 'aria-current="page"' : ""}>${pathBadge(item)}<span><strong>${escapeHtml(item)}</strong><small>${lessonsDone(item)} of ${lessonCatalog[item].lessons.length}</small></span></a>`).join("")}</nav>
    <section class="road-card is-${SLUGS[language]}">
      <div class="road-head"><div><h2>${escapeHtml(language)}</h2><p>${escapeHtml(course.description)}</p></div>
        <a class="button" href="${lessonLink(language, Math.min(done, total - 1))}">${done === 0 ? "Start the path" : done === total ? "Practice again" : `Continue lesson ${done + 1}`}</a></div>
      <div class="road">
        <svg viewBox="0 0 1000 420" preserveAspectRatio="none" aria-hidden="true"><path class="road-base" d="${ROAD}"/><path class="road-done" d="${ROAD}" pathLength="100" style="--reach:${roadShare(done)}"/><path class="road-dash" d="${ROAD}"/></svg>
        <ol>${course.lessons.map((lesson, index) => {
          const state = index < done ? "is-done" : index === done ? "is-now" : "is-locked";
          const inside = `<span class="stop-dot">${index < done ? icon("check") : index === done ? index + 1 : icon("lock")}</span><span class="stop-text"><strong>${escapeHtml(lesson.title)}</strong><small>${index < done ? "Finished" : index === done ? "Up next" : "Locked"}</small></span>`;
          return `<li class="stop ${state}" style="--x:${STOPS[index][0]}%;--y:${STOPS[index][1]}%;--i:${index}">${index <= done ? `<a href="${lessonLink(language, index)}">${inside}</a>` : `<span class="stop-locked">${inside}</span>`}</li>`;
        }).join("")}</ol>
      </div>
    </section>
    <a class="project-strip" href="#/projects/${SLUGS[language]}">${icon("hammer")}<span><strong>${escapeHtml(window.codeUpProjects[language].title)}</strong><small>${app.state.projectCompletions[language] ? "Project finished. Open it to improve it." : `The ${escapeHtml(language)} project. Build it when you feel ready.`}</small></span>${icon("right")}</a>`;
}

/* ==================== 2. A lesson ==================== */

const STEP_NAMES = ["Learn", "Try it", "Quick check", "Your turn"];

// Looks at a coding challenge and lists what is done and what is missing.
export function checkPractice(language, practice, source, result = null) {
  const checks = (practice.must || []).map(([label, pattern]) => ({ label, passed: pattern.test(source) }));
  if (practice.expect !== undefined) {
    const { output, error } = result || runCode(language, source);
    checks.push({ label: "Shows the right output", passed: !error && output.join("\n").trimEnd() === practice.expect });
  }
  return checks;
}
export const checklist = checks => `<ul class="checklist">${checks.map(({ label, passed }) => `<li class="${passed ? "is-done" : ""}"><span>${icon("check")}</span>${escapeHtml(label)}</li>`).join("")}</ul>`;

export function renderLesson(view, slug, number) {
  const language = languageFromSlug(slug);
  const index = Number(number) - 1;
  const lesson = lessonCatalog[language]?.lessons[index];
  if (!lesson) { window.location.replace("#/learn"); return; }
  if (index > lessonsDone(language)) {
    showToast("Finish the lesson before this one to unlock it.");
    window.location.replace(`#/learn/${slug}`);
    return;
  }
  const player = createPlayer(view, { title: `${language}: ${lesson.title}`, exit: `#/learn/${slug}`, total: STEP_NAMES.length });
  const stepLabel = step => `<p class="step-label">${STEP_NAMES[step]}</p>`;

  function learn() {
    player.progress(0);
    player.back(null);
    player.show(`${stepLabel(0)}<div class="learn-step"><div><h2>${escapeHtml(lesson.title)}</h2><p class="lead">${escapeHtml(lesson.concept)}</p>
      <ul class="key-points">${lesson.points.map((point, i) => `<li style="--i:${i}">${icon("bulb")}<span>${escapeHtml(point)}</span></li>`).join("")}</ul></div>
      <div class="learn-code">${codeBlock(lesson.code, language)}</div></div>`);
    player.action("Try it out", tryIt);
  }

  function tryIt() {
    player.progress(1);
    player.back(learn);
    const advice = language === "HTML & CSS" ? "Change the code and watch the preview update."
      : language === "SQL" ? "Run the query, then change it and run it again. You cannot break anything."
      : "Step through the program to watch each variable change. Then edit the code and run it.";
    player.show(`${stepLabel(1)}<h2>See it run</h2><p class="lead">${advice}</p><div data-bench-box></div>`);
    createWorkbench(player.body.querySelector("[data-bench-box]"), { code: lesson.code, language, autoStep: ["JavaScript", "Python", "Code Reading"].includes(language) });
    player.action("I'm ready for a question", quiz);
  }

  function quiz() {
    player.progress(2);
    player.back(tryIt);
    player.show(`<div class="question-label">${stepLabel(2)}</div><div data-question></div>`);
    const question = drawQuestion(player.body.querySelector("[data-question]"), { ...lesson, code: lesson.code, language }, ready => { player.enable(ready); if (ready) player.clearFeedback(); });
    player.action("Check answer", () => {
      if (!question.check()) {
        question.markWrong();
        playSound("wrong");
        rememberMiss(language, index);
        player.feedback("wrong", "Not quite", `${lesson.concept} Look for the part of the code that demonstrates this idea, then try again.`);
        player.enable(false);
        return;
      }
      question.lock();
      playSound("correct");
      player.feedback("correct", "That's right!", lesson.why);
      player.action("Write some code", practice, { focus: true });
    }, { disabled: true });
  }

  function practice() {
    const task = lesson.practice;
    player.progress(3);
    player.back(quiz);
    player.show(`${stepLabel(3)}<h2>${escapeHtml(task.task)}</h2>
      <div class="practice-help"><div data-checks></div><div class="help-buttons"><button type="button" class="quiet-button" data-hint>${icon("bulb")}Show a hint</button><button type="button" class="quiet-button" data-solution hidden>${icon("eye")}Show one solution</button></div></div>
      <p class="hint-box" hidden>${escapeHtml(task.hint)}</p><div data-bench-box></div>
      ${task.expect === undefined ? "" : `<details class="goal" open><summary>What the output should look like</summary><pre>${escapeHtml(task.expect)}</pre></details>`}`);
    const checksBox = player.body.querySelector("[data-checks]");
    const solutionButton = player.body.querySelector("[data-solution]");
    let tries = 0;
    let solved = false;
    // Requirements about the code are checked while typing. Output is checked on Run.
    const update = (source, result, final = false) => {
      const checks = checkPractice(language, task, source, result || { output: [], error: "not run yet" });
      checksBox.innerHTML = checklist(checks);
      if (checks.every(check => check.passed)) {
        if (!solved) { solved = true; playSound("correct"); }
        player.feedback("correct", "It works!", "You wrote that code yourself.");
        player.action("Finish lesson", finish, { focus: final });
      } else {
        solved = false;
        if (final) {
          tries += 1;
          playSound("wrong");
          player.feedback("wrong", "Almost there", result?.error || `Still to do: ${checks.find(check => !check.passed).label}.`);
          if (tries >= 2) solutionButton.hidden = false;
        } else player.clearFeedback();
        player.action("Check my code", check);
      }
    };
    const bench = createWorkbench(player.body.querySelector("[data-bench-box]"), {
      code: task.starter, language,
      onChange: source => update(source, null),
      onResult: (source, result) => update(source, result, true)
    });
    function check() { bench.run(); }
    update(task.starter, null);
    player.body.querySelector("[data-hint]").addEventListener("click", event => { player.body.querySelector(".hint-box").hidden = false; event.currentTarget.disabled = true; });
    solutionButton.addEventListener("click", () => { bench.editor.value = task.solution; showToast("Read it line by line before you run it."); });
  }

  async function finish() {
    player.enable(false);
    try {
      const reward = await completeLesson(language, index);
      const last = index === lessonCatalog[language].lessons.length - 1;
      celebrate(view, {
        title: last && reward ? `${language} path complete!` : reward ? "Lesson complete!" : "Good practice!",
        text: reward ? `You finished "${lesson.title}" and wrote working code of your own.` : "You have already earned the reward for this lesson.",
        reward,
        actions: [last ? { label: "Build the project", href: `#/projects/${slug}`, primary: true } : { label: "Next lesson", href: lessonLink(language, index + 1), primary: true },
          { label: "Spend coins in town", href: "#/town" }, { label: "Back to the road", href: `#/learn/${slug}` }]
      });
    } catch (error) {
      player.feedback("wrong", "Your answer was right, but it could not be saved", error.message);
      player.action("Try saving again", finish);
    }
  }

  learn();
}

/* ==================== 3. Guided projects ==================== */

export function renderProjects(view) {
  const projects = Object.entries(window.codeUpProjects);
  view.innerHTML = `
    <header class="page-head"><div><h1 tabindex="-1">Projects</h1><p>Put your skills together. You get a goal and a checklist, and the code is yours.</p></div>
      <span class="count-pill">${projects.filter(([language]) => app.state.projectCompletions[language]).length} of ${projects.length} finished</span></header>
    <div class="project-list">${projects.map(([language, project], i) => `
      <a class="project-row is-${SLUGS[language]}" href="#/projects/${SLUGS[language]}" style="--i:${i}">${pathBadge(language)}
        <span class="project-copy"><strong>${escapeHtml(project.title)}</strong><span>${escapeHtml(project.prompt)}</span><small>${escapeHtml(language)}, about ${project.minutes} minutes</small></span>
        <span class="project-state">${app.state.projectCompletions[language] ? `<span class="done-pill">${icon("check")}Finished</span>` : `<span class="reward-pill">+50 XP, +10 coins</span>`}</span>${icon("right")}</a>`).join("")}</div>`;
}

export function renderProject(view, slug) {
  const language = languageFromSlug(slug);
  const project = window.codeUpProjects[language];
  if (!project) { window.location.replace("#/projects"); return; }
  const draftKey = `codeup-project-${slug}`; // Unfinished work stays in this browser.
  let draft = null;
  try { draft = localStorage.getItem(draftKey); } catch { /* Drafts are optional. */ }
  view.innerHTML = `
    <a class="back-link" href="#/projects">${icon("left")}All projects</a>
    <header class="page-head"><div class="with-badge">${pathBadge(language)}<div><h1 tabindex="-1">${escapeHtml(project.title)}</h1><p>${escapeHtml(project.prompt)}</p></div></div></header>
    <section class="project-goals"><div data-checks></div>
      <details class="hint"><summary>${icon("bulb")}I need a hint</summary><p>${escapeHtml(project.hint)}</p></details>
      <div class="project-finish"><button type="button" class="button" data-finish disabled>Finish project</button><p role="status" aria-live="polite" data-status></p></div></section>
    <div data-bench-box></div>`;
  const button = view.querySelector("[data-finish]");
  const status = view.querySelector("[data-status]");
  let current = draft ?? project.starter;
  const review = source => {
    current = source;
    const { results } = project.review(source);
    view.querySelector("[data-checks]").innerHTML = checklist(results);
    const left = results.filter(result => !result.passed).length;
    button.disabled = left > 0;
    status.textContent = left ? `${left} thing${left === 1 ? "" : "s"} left to do.` : "Every requirement is met.";
  };
  let timer = null;
  const bench = createWorkbench(view.querySelector("[data-bench-box]"), {
    code: current, language, resetTo: project.starter,
    onChange: source => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => review(source), 250);
      try { localStorage.setItem(draftKey, source); } catch { /* Drafts are optional. */ }
    }
  });
  review(current);
  button.addEventListener("click", async () => {
    window.clearTimeout(timer);
    review(bench.editor.value); // Read the editor directly so the latest keystroke is never missed.
    if (button.disabled) return;
    button.disabled = true;
    try {
      const reward = await completeProject(language);
      if (reward) {
        confetti();
        playSound("finish");
        status.textContent = `Project finished! You earned ${reward.xp} XP and ${reward.coins} coins.${reward.levelUp ? ` You also reached level ${reward.levelUp.level}!` : ""}`;
      } else status.textContent = "Nice improvement! You already earned the reward for this project.";
    } catch (error) {
      status.textContent = `Your project passed, but it could not be saved: ${error.message}`;
    }
    button.disabled = false;
  });
}
