/*
  account.js: signing up and signing in.

    1. Any button with data-open-account opens the form.
    2. The form can switch between "Create your account" and "Sign in".
    3. After signing in, the page reloads and script.js loads the account.
    4. Progress made as a guest is copied into a brand-new account.
*/
import { api, app } from "./state.js";

const dialog = document.getElementById("accountDialog");
const form = document.getElementById("accountForm");
const errorBox = document.getElementById("accountError");
const submitButton = document.getElementById("accountSubmit");
const modeToggle = document.getElementById("authModeToggle");
let registering = true;

// Boxes that signing in does not need are hidden and turned off.
function setMode(register) {
  registering = register;
  document.getElementById("accountTitle").textContent = register ? "Create your account" : "Welcome back";
  document.getElementById("accountSubtitle").textContent = register ? "Save your progress and learn with friends." : "Sign in to pick up where you left off.";
  form.querySelectorAll(".register-field").forEach(field => {
    field.hidden = !register;
    field.querySelectorAll("input").forEach(input => { input.disabled = !register; });
  });
  submitButton.textContent = register ? "Create account" : "Sign in";
  modeToggle.textContent = register ? "Already have an account? Sign in" : "New here? Create an account";
  form.elements.password.autocomplete = register ? "new-password" : "current-password"; // Helps password managers.
  errorBox.hidden = true;
}

// The browser's own <dialog> keeps the keyboard inside the form, closes with
// Escape, and returns the focus to the button that opened it.
document.addEventListener("click", event => {
  if (event.target.closest("[data-open-account]")) { setMode(true); dialog.showModal(); }
});
document.getElementById("accountClose").addEventListener("click", () => dialog.close());
dialog.addEventListener("mousedown", event => { if (event.target === dialog) dialog.close(); }); // A click outside the form
modeToggle.addEventListener("click", () => setMode(!registering));

form.addEventListener("submit", async event => {
  event.preventDefault(); // Do not let the browser load a new page.
  const fields = form.elements;
  const data = { email: fields.email.value.trim(), password: fields.password.value };
  if (registering) Object.assign(data, { name: fields.displayName.value.trim(), username: fields.username.value.trim(), goal: fields.goal.value });

  submitButton.disabled = true; // Prevents a double click from sending twice.
  errorBox.hidden = true;
  try {
    await api(registering ? "/api/auth/register" : "/api/auth/login", "POST", data);
    if (registering) await copyGuestProgress();
    window.location.reload();
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.hidden = false;
    submitButton.disabled = false;
  }
});

async function copyGuestProgress() {
  try {
    const progress = app.state;
    const snippets = (await api("/api/sandbox/snippets")).snippets; // Still in guest mode here.
    app.guest = false;
    await api("/api/state", "PUT", { state: progress });
    for (const { title, language, code } of snippets) await api("/api/sandbox/snippets", "POST", { title, language, code });
    // Remove it so the next person on this computer does not inherit it.
    ["codeup-guest-state", "codeup-guest-snippets", "codeup-guest-profile"].forEach(key => localStorage.removeItem(key));
  } catch (error) {
    // The account itself was created, so this must not stop the sign-up.
    console.warn("Guest progress could not be copied:", error.message);
  }
}
