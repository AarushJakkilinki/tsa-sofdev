import {
  runJavaScriptPractice,
  runPythonPractice,
  runSqlPractice
} from "./sandbox-engines.js";

if (typeof window !== "undefined") {
  window.CodeUpSandboxEngines = { runJavaScriptPractice, runPythonPractice, runSqlPractice };
}

const sandboxOutputTemplate = `
  <section class="sandbox-output" id="sandboxOutput" aria-live="polite" hidden>
    <div class="sandbox-output-heading"><strong>Output</strong><button id="clearSandboxOutput" type="button">Clear</button></div>
    <pre id="sandboxOutputText"></pre>
  </section>`;

function sandboxLanguage() {
  const active = document.querySelector(".sandbox-language-tabs .language-tab[aria-selected='true']");
  return active ? (active.dataset.sandboxLanguage || active.textContent.trim()) : "JavaScript";
}

function showSandboxOutput(node) {
  let output = document.getElementById("sandboxOutput");
  if (!output) {
    const editorActions = document.querySelector(".editor-actions");
    if (!editorActions) return;
    editorActions.insertAdjacentHTML("afterend", sandboxOutputTemplate);
    output = document.getElementById("sandboxOutput");
  }
  const clearButton = document.getElementById("clearSandboxOutput");
  if (clearButton && clearButton.dataset.codeupReady !== "true") {
    clearButton.dataset.codeupReady = "true";
    clearButton.addEventListener("click", () => {
      output.hidden = true;
    });
  }
  output.hidden = false;
  const text = document.getElementById("sandboxOutputText");
  text.replaceChildren(node);
}

function runHtmlSandbox(source) {
  const iframe = document.createElement("iframe");
  iframe.className = "sandbox-html-preview";
  iframe.title = "HTML and CSS preview";
  iframe.sandbox = "";
  iframe.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data: blob:"></head><body>${source}</body></html>`;
  showSandboxOutput(iframe);
}

function replaceSandboxRunButton() {
  let runButton = document.getElementById("runCode");
  if (!runButton) runButton = document.querySelector(".runner-disabled");
  if (runButton && !runButton.id) runButton.id = "runCode";
  if (!runButton || runButton.dataset.codeupReady === "true") return;
  runButton.dataset.codeupReady = "true";
  runButton.textContent = "Run code";
  runButton.disabled = false;
  runButton.className = "account-submit run-code-button";
  runButton.addEventListener("click", () => {
    const code = document.getElementById("sandboxCode")?.value || "";
    const language = sandboxLanguage();
    try {
      if (!window.CodeUpSandboxEngines) {
        throw new Error("The practice tools are still loading. Please try again.");
      }
      if (language === "JavaScript" || language === "Code Reading") {
        showSandboxOutput(document.createTextNode(window.CodeUpSandboxEngines.runJavaScriptPractice(code)));
      } else if (language === "HTML & CSS") {
        runHtmlSandbox(code);
      } else if (language === "Python") {
        showSandboxOutput(document.createTextNode(window.CodeUpSandboxEngines.runPythonPractice(code)));
      } else if (language === "SQL") {
        showSandboxOutput(document.createTextNode(window.CodeUpSandboxEngines.runSqlPractice(code)));
      }
    } catch (error) {
      showSandboxOutput(document.createTextNode(error.message));
    }
  });
}

if (typeof document !== "undefined" && typeof window !== "undefined") {
  const sandboxRunnerObserver = new MutationObserver(replaceSandboxRunButton);
  sandboxRunnerObserver.observe(document.getElementById("dynamicPageContent"), { childList: true });
  replaceSandboxRunButton();
}
