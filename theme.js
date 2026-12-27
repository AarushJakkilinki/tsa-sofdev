// theme.js: applies the saved theme before the page is drawn, so that a dark page
// never flashes white. It is separate and tiny because it must run first.
try {
  const saved = localStorage.getItem("codeup-theme");
  const dark = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.classList.toggle("theme-dark", dark);
} catch { /* Storage can be blocked. The light theme is used then. */ }
