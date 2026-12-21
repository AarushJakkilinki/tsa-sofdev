const projectByLanguage = {
  JavaScript: {
    title: "Personalized name tag",
    prompt: "Create a learnerName variable and print a friendly greeting.",
    starter: 'let learnerName = "Avery";\n// Print a greeting below',
    hint: 'console.log("Hello, " + learnerName + "!");',
    run(source) {
      if (!/\blet\s+learnerName\s*=/.test(source)) return false;
      try {
        const output = window.CodeUpSandboxEngines.runJavaScriptPractice(source);
        return output.toLowerCase().includes("hello") ? output : false;
      } catch { return false; }
    }
  },
  "HTML & CSS": {
    title: "Profile card",
    prompt: "Build a profile card with a heading, a short paragraph, and a CSS background color.",
    starter: '<article class="profile-card">\n  <h1>My Profile</h1>\n  <p>I am learning to code!</p>\n</article>\n<style>\n.profile-card { background: lavender; padding: 20px; }\n</style>',
    hint: "Use a semantic article, an h1, a paragraph, and a CSS rule for .profile-card.",
    run(source) {
      return /<h1\b[\s\S]*?<\/h1>/i.test(source) && /<p\b[\s\S]*?<\/p>/i.test(source) && /\.profile-card\s*\{[\s\S]*?background\s*:/i.test(source)
        ? "Your profile card has a heading, description, and styled background." : false;
    }
  },
  Python: {
    title: "Mini tip calculator",
    prompt: "Store a bill amount and tip amount, add them, and print the total.",
    starter: "bill = 24\ntip = 5\ntotal = bill + tip\nprint(total)",
    hint: "Create a total variable by adding bill and tip, then print(total).",
    run(source) {
      try {
        const output = window.CodeUpSandboxEngines.runPythonPractice(source);
        return /\btotal\s*=/.test(source) && /print\(\s*total\s*\)/.test(source) && output === "29" ? output : false;
      } catch { return false; }
    }
  },
  SQL: {
    title: "Student score report",
    prompt: "Query the sample students table and show each student's name and score.",
    starter: "SELECT name, score\nFROM students;",
    hint: "Select both name and score from the students table.",
    run(source) {
      try {
        const output = window.CodeUpSandboxEngines.runSqlPractice(source);
        return /SELECT\s+name\s*,\s*score\s+FROM\s+students/i.test(source) ? output : false;
      } catch { return false; }
    }
  },
  "Code Reading": {
    title: "Trace the score",
    prompt: "Trace the variable changes and print the final score of 12.",
    starter: "let score = 5;\nscore += 7;\nconsole.log(score);",
    hint: "Start at 5, add 7, then log the updated variable.",
    run(source) {
      try {
        const output = window.CodeUpSandboxEngines.runJavaScriptPractice(source);
        return output.trim() === "12" ? output : false;
      } catch { return false; }
    }
  }
};
window.codeUpProjects = projectByLanguage;
const projectApiBase = window.location.port === "5500"
  ? `${window.location.protocol}//${window.location.hostname}:5000`
  : "";

async function projectApiRequest(path, options = {}) {
  const response = await fetch(`${projectApiBase}${path}`, {
    credentials: projectApiBase ? "include" : "same-origin",
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  if (!(response.headers.get("content-type") || "").includes("application/json")) {
    throw new Error("The CodeUp API returned an unexpected response. Check that the Node server is running.");
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "The project could not be saved.");
  return result;
}

function escapeProjectText(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

async function completeProject(language) {
  const state = await projectApiRequest("/api/state");
  const nextState = state.state;
  nextState.projectCompletions = nextState.projectCompletions || {};
  if (nextState.projectCompletions[language]) return false;

  nextState.projectCompletions[language] = true;
  nextState.xp = (Number(nextState.xp) || 0) + 50;
  nextState.currency = (Number(nextState.currency) || 0) + 10;
  await projectApiRequest("/api/state", {
    method: "PUT",
    body: JSON.stringify({ state: nextState })
  });
  window.refreshProgressDisplay(nextState);
  return true;
}

function renderProjectPanel() {
  const languagePanel = document.querySelector(".language-panel");
  if (!languagePanel || document.getElementById("learningProject")) return;

  const tab = document.querySelector(".language-tab[aria-selected='true']");
  if (!tab) return;
  const language = tab.dataset.languageTab || tab.textContent.trim();
  const project = projectByLanguage[language];
  if (!project) return;

  const panel = document.createElement("section");
  panel.className = "learning-project";
  panel.id = "learningProject";
  panel.innerHTML = `
    <p class="section-kicker">FIRST PROJECT</p>
    <div class="project-heading">
      <div><h2>${escapeProjectText(project.title)}</h2><p>${escapeProjectText(project.prompt)}</p></div>
      <span class="project-reward">Project reward · 50 XP + 10 coins</span>
    </div>
    <label for="projectCode">Your code</label>
    <textarea id="projectCode" spellcheck="false">${escapeProjectText(project.starter)}</textarea>
    <details class="project-hint"><summary>Need a hint?</summary><pre><code>${escapeProjectText(project.hint)}</code></pre></details>
    <button class="account-submit" id="checkProject" type="button">Check my project</button>
    <p class="project-feedback" id="projectFeedback" role="status" aria-live="polite"></p>`;
  languagePanel.appendChild(panel);

  document.getElementById("checkProject").addEventListener("click", async () => {
    const source = document.getElementById("projectCode").value;
    const feedback = document.getElementById("projectFeedback");
    const output = project.run(source);
    if (!output) {
      feedback.textContent = "Not quite yet. Review the project requirements and hint, then try again.";
      return;
    }
    const checkButton = document.getElementById("checkProject");
    checkButton.disabled = true;
    try {
      const awarded = await completeProject(language);
      let preview = document.getElementById("projectPreview");
      if (!preview) {
        preview = document.createElement("pre");
        preview.id = "projectPreview";
        preview.className = "project-preview";
        document.getElementById("checkProject").after(preview);
      }
      preview.textContent = output;
      const liveFeedback = document.getElementById("projectFeedback");
      if (liveFeedback) liveFeedback.textContent = awarded
        ? "Project complete! You earned 50 XP and 10 coins."
        : "Project complete. This project has already awarded its rewards.";
    } catch (error) {
      const liveFeedback = document.getElementById("projectFeedback");
      if (liveFeedback) liveFeedback.textContent = `Your project passed, but it could not be saved: ${error.message}`;
    } finally {
      const liveButton = document.getElementById("checkProject");
      if (liveButton) liveButton.disabled = false;
    }
  });
}

const projectObserver = new MutationObserver(() => renderProjectPanel());
projectObserver.observe(document.getElementById("dynamicPageContent"), { childList: true });
window.addEventListener("load", renderProjectPanel);
