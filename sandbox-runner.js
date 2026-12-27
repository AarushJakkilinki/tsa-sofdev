/*
  sandbox-runner.js: the workbench, which is the code editor together with its Run
  button, output, and "Step through" view. Lessons, projects, and the Playground
  all use this one workbench.
*/
import { runCode, runJavaScriptPractice, runPythonPractice, runSqlPractice } from "./sandbox-engines.js";
import { createEditor, escapeHtml, icon, calmMotion } from "./ui.js";

// Shares the engines with projects.js, which is not a module and cannot import them.
window.CodeUpSandboxEngines = { runJavaScriptPractice, runPythonPractice, runSqlPractice };

/*
  Shows HTML and CSS in an iframe, which is a page inside the page.
  An empty "sandbox" blocks scripts and any access to CodeUp, and the security
  policy blocks downloads from other websites.
*/
function htmlPreview(source) {
  const iframe = document.createElement("iframe");
  iframe.className = "bench-preview";
  iframe.title = "HTML and CSS preview";
  iframe.setAttribute("sandbox", "");
  iframe.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data: blob:"><style>body{font-family:system-ui,sans-serif;margin:16px;color:#16243d;background:#fff}</style></head><body>${source}</body></html>`;
  return iframe;
}

const resultTable = result => (result.message
  ? `<p class="sql-message">${icon("check")}${escapeHtml(result.message)}</p>`
  : `<div class="table-scroll"><table class="sql-table"><thead><tr>${result.columns.map(name => `<th>${escapeHtml(name)}</th>`).join("")}</tr></thead>
     <tbody>${result.rows.map((row, i) => `<tr style="--i:${i}">${row.map(value => `<td>${escapeHtml(value ?? "NULL")}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="${result.columns.length}">No rows match.</td></tr>`}</tbody></table></div>`);

/*
  Builds a workbench inside "box".
    code, language   what to start with
    onResult         called after every run with the code and its result
    onChange         called when the code changes
    autoStep         starts the step-through view and plays it
    resetTo          the code that the Reset button brings back
*/
export function createWorkbench(box, { code, language, onResult = () => {}, onChange = () => {}, autoStep = false, resetTo = code }) {
  const isHtml = language === "HTML & CSS";
  const canStep = !isHtml && language !== "SQL";
  box.classList.add("bench");
  box.innerHTML = `
    <div class="bench-main">
      <div class="bench-bar"><span class="bench-language">${escapeHtml(language === "Code Reading" ? "JavaScript" : language)}</span>
        <button type="button" class="quiet-button" data-bench="reset">${icon("refresh")}Reset</button></div>
      <div data-bench="editor"></div>
      <label class="bench-input" hidden>Typed answer for input() <input type="text" value="14" maxlength="60"></label>
      <div class="bench-actions">
        <button type="button" class="button small" data-bench="run">${icon("play")}${isHtml ? "Refresh preview" : "Run code"}</button>
        ${canStep ? `<button type="button" class="button small ghost" data-bench="step">${icon("eye")}Step through</button>` : ""}
      </div>
    </div>
    <div class="bench-side">
      <div class="bench-bar"><span class="bench-title">${isHtml ? "Preview" : "Output"}</span></div>
      <div class="stepper" hidden>
        <div class="step-controls">
          <button type="button" class="icon-button" data-bench="back" aria-label="Previous step">${icon("left")}</button>
          <button type="button" class="icon-button" data-bench="play" aria-label="Play steps">${icon("play")}</button>
          <button type="button" class="icon-button" data-bench="next" aria-label="Next step">${icon("right")}</button>
          <span class="step-count"></span>
          <button type="button" class="quiet-button" data-bench="close">${icon("close")}Close</button>
        </div>
        <div class="step-track"><span></span></div>
        <p class="step-note" aria-live="polite"></p>
        <div class="variables"></div>
        <p class="output-label">Printed so far</p>
      </div>
      <div class="bench-output" aria-live="polite"><p class="bench-empty">${isHtml ? "" : "Run the code to see what it does."}</p></div>
    </div>`;
  const find = name => box.querySelector(`[data-bench="${name}"]`);
  const output = box.querySelector(".bench-output");
  const stepper = box.querySelector(".stepper");
  const inputRow = box.querySelector(".bench-input");
  let steps = null;
  let position = 0;
  let timer = null;
  let previewTimer = null;

  const usesInput = () => language === "Python" && /\binput\s*\(/.test(editor.value);
  const options = trace => ({ trace, inputs: usesInput() ? Array(20).fill(inputRow.querySelector("input").value) : [] });
  const showLines = lines => { output.innerHTML = lines.map(line => `<div class="output-line">${escapeHtml(line) || " "}</div>`).join(""); };

  const editor = createEditor(find("editor"), {
    code, language, label: `${language} code editor`,
    onRun: () => run(),
    onChange: value => {
      inputRow.hidden = !usesInput();
      onChange(value);
      // A webpage updates by itself shortly after the typing stops.
      if (isHtml) { window.clearTimeout(previewTimer); previewTimer = window.setTimeout(() => { if (box.isConnected) output.replaceChildren(htmlPreview(editor.value)); }, 350); }
    }
  });
  inputRow.hidden = !usesInput();

  function run() {
    closeStepper();
    if (isHtml) {
      output.replaceChildren(htmlPreview(editor.value));
      onResult(editor.value, { output: [], error: null });
      return;
    }
    const result = runCode(language, editor.value, options(false));
    if (language === "SQL") output.innerHTML = result.results.map(resultTable).join("");
    else showLines(result.output);
    if (result.error) {
      output.insertAdjacentHTML("beforeend", `<div class="output-error">${icon("bulb")}<span>${escapeHtml(result.error)}</span></div>`);
      editor.markLine(result.line, "error");
    } else {
      editor.markLine(null);
      if (!result.output.length) output.innerHTML = `<p class="bench-empty">The program finished without printing anything.</p>`;
    }
    onResult(editor.value, result);
  }

  /* ---------- Step through ---------- */

  function openStepper() {
    const result = runCode(language, editor.value, options(true));
    if (!result.trace.length) { run(); return; }
    steps = result;
    position = 0;
    stepper.hidden = false;
    box.classList.add("is-stepping");
    editor.lock(true);
    box.querySelector(".bench-title").textContent = "Step through";
    showStep();
  }
  function closeStepper() {
    togglePlay(false);
    if (!steps) return;
    steps = null;
    stepper.hidden = true;
    box.classList.remove("is-stepping");
    editor.lock(false);
    editor.markLine(null);
    box.querySelector(".bench-title").textContent = "Output";
  }
  function showStep() {
    const { trace, output: lines, error } = steps;
    const step = trace[position];
    const before = new Map((trace[position - 1]?.variables || []).map(item => [item.name, item.value]));
    const last = position === trace.length - 1;
    box.querySelector(".step-count").textContent = `Step ${position + 1} of ${trace.length}`;
    box.querySelector(".step-track span").style.transform = `scaleX(${(position + 1) / trace.length})`;
    box.querySelector(".step-note").textContent = step.line ? `Line ${step.line} runs next.` : "The program is finished.";
    box.querySelector(".variables").innerHTML = step.variables.length
      ? step.variables.map(({ name, value }) => `<div class="variable ${before.get(name) !== value ? "is-new" : ""}"><span>${escapeHtml(name)}</span><b>${escapeHtml(value)}</b></div>`).join("")
      : `<p class="bench-empty">No variables yet.</p>`;
    showLines(lines.slice(0, last && !error ? lines.length : step.outputCount));
    if (last && error) output.insertAdjacentHTML("beforeend", `<div class="output-error">${icon("bulb")}<span>${escapeHtml(error)}</span></div>`);
    editor.markLine(step.line, last && error ? "error" : "step");
    find("back").disabled = position === 0;
    find("next").disabled = last;
    if (last) togglePlay(false);
  }
  function move(amount) {
    if (!steps) return;
    position = Math.max(0, Math.min(steps.trace.length - 1, position + amount));
    showStep();
  }
  function togglePlay(on = !timer) {
    window.clearInterval(timer);
    timer = null;
    if (on && steps) {
      if (position === steps.trace.length - 1) { position = 0; showStep(); }
      timer = window.setInterval(() => { if (box.isConnected) move(1); else window.clearInterval(timer); }, 1000);
    }
    const button = find("play");
    button.innerHTML = icon(timer ? "pause" : "play");
    button.setAttribute("aria-label", timer ? "Pause" : "Play steps");
  }

  find("run").addEventListener("click", run);
  find("step")?.addEventListener("click", openStepper);
  find("reset").addEventListener("click", () => { closeStepper(); editor.value = resetTo; editor.focus(); });
  find("back").addEventListener("click", () => { togglePlay(false); move(-1); });
  find("next").addEventListener("click", () => { togglePlay(false); move(1); });
  find("play").addEventListener("click", () => togglePlay());
  find("close").addEventListener("click", closeStepper);

  if (isHtml) output.replaceChildren(htmlPreview(code));
  if (autoStep) {
    openStepper();
    // Start playing once the learner can see it.
    if (!calmMotion()) {
      const watcher = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        watcher.disconnect();
        if (steps && position === 0) togglePlay(true);
      }, { threshold: 0.4 });
      watcher.observe(box);
    }
  }
  return { editor, run };
}
