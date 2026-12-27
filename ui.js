/*
  ui.js: small tools that every page shares.
    1. Safe text and icons
    2. Motion: messages, confetti, and counting numbers
    3. Sound effects
    4. Code coloring and the code editor
*/

/* ==================== 1. Safe text and icons ==================== */

// Makes text safe to place inside HTML, so "<" is shown instead of starting a tag.
export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

// Each icon is a set of lines on a 24 by 24 grid.
const ICONS = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z", book: "M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14",
  hammer: "M14 7l-9 9 3 3 9-9M12 5l3-2 6 6-2 3z", trophy: "M8 4h8v6a4 4 0 0 1-8 0zM8 6H4c0 4 2 5 4 5M16 6h4c0 4-2 5-4 5M12 14v4M8 20h8",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5c2.5.8 3.5 2.8 3.5 5.5",
  gear: "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1",
  map: "M9 4L3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5zM9 4v13.5M15 6.5V20", code: "M8 7l-5 5 5 5M16 7l5 5-5 5", game: "M7 8h10a5 5 0 0 1 5 5v1a3 3 0 0 1-5.5 1.7L15 14H9l-1.5 1.7A3 3 0 0 1 2 14v-1a5 5 0 0 1 5-5zM7 10v3M5.5 11.5h3M16 11.5h.1",
  town: "M3 20V10l5-4 5 4v10M13 20V8l4-3 4 3v12M2 20h20M7 20v-5h2v5M17 12h.1M17 16h.1", medal: "M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 10L5 3h5l2 4 2-4h5l-3.5 7M12 12.5v5M10.5 14l1.5-1.5",
  bell: "M6 17V11a6 6 0 0 1 12 0v6l2 1H4zM10 21h4", flame: "M12 21c4 0 7-2.7 7-6.7 0-5-5-6.3-4.5-11.3C10 5 9 8.5 9.5 11 8 10.5 7.5 9.5 7.5 8.5 6 10 5 12 5 14.3 5 18.3 8 21 12 21z",
  check: "M5 12.5l4.5 4.5L19 7.5", lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3", play: "M7 4.5l12 7.5-12 7.5z", pause: "M8 5v14M16 5v14", step: "M5 5l9 7-9 7zM18 5v14",
  close: "M6 6l12 12M18 6L6 18", plus: "M12 5v14M5 12h14", trash: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13", save: "M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1 1M17.4 17.4l1 1M5.6 18.4l1-1M17.4 6.6l1-1", moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z",
  right: "M5 12h14M13 6l6 6-6 6", left: "M19 12H5M11 6l-6 6 6 6", up: "M12 19V5M6 11l6-6 6 6", down: "M12 5v14M6 13l6 6 6-6", chevron: "M7 10l5 5 5-5",
  heart: "M12 20S4 15 4 9.5A4.2 4.2 0 0 1 12 7.5 4.2 4.2 0 0 1 20 9.5C20 15 12 20 12 20z", refresh: "M19 12a7 7 0 1 1-2-5l2 2M19 4v5h-5",
  bulb: "M9 17c0-2-3-3.5-3-7.5a6 6 0 0 1 12 0c0 4-3 5.5-3 7.5zM9.5 20.5h5", shield: "M12 3l8 3v5.5c0 5-3.5 8-8 9.5-4.5-1.5-8-4.5-8-9.5V6z", bug: "M8 9a4 4 0 0 1 8 0v6a4 4 0 0 1-8 0zM8 12H3M21 12h-5M8 9L5 6M16 9l3-3M8 15l-3 3M16 15l3 3",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5", list: "M10 6h10M10 12h10M10 18h10M4 6h1M4 12h1M4 18h1", star: "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z", eye: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"
};
export function icon(name, className = "") {
  return `<svg class="icon ${className}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name] || ICONS.star}"/></svg>`;
}
export const coin = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="var(--gold)"/><circle cx="12" cy="12" r="7" fill="none" stroke="#a86b00" stroke-width="1.6" opacity=".55"/><path d="M10 9l-3 3 3 3M14 9l3 3-3 3" fill="none" stroke="#7a4d00" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/* ==================== 2. Motion ==================== */

// True when the learner, or their computer, asked for less movement.
export function calmMotion() {
  return document.documentElement.classList.contains("reduce-motion") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Shows a short message at the bottom of the page.
export function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 3200);
}

// Counts a number up to its new value instead of jumping.
export function countTo(element, value) {
  const from = Number(element.dataset.value || 0);
  element.dataset.value = value;
  window.cancelAnimationFrame(element.countFrame);
  if (calmMotion() || from === value || document.hidden) { element.textContent = value.toLocaleString(); return; }
  const start = performance.now();
  const tick = now => {
    const progress = Math.min(1, (now - start) / 700);
    element.textContent = Math.round(from + (value - from) * (1 - (1 - progress) ** 3)).toLocaleString();
    if (progress < 1) element.countFrame = window.requestAnimationFrame(tick);
  };
  element.countFrame = window.requestAnimationFrame(tick);
}

// Throws confetti from the middle of the page, then cleans up after itself.
export function confetti() {
  if (calmMotion() || document.hidden) return;
  const canvas = document.createElement("canvas");
  canvas.className = "confetti";
  document.body.append(canvas);
  const scale = Math.min(2, window.devicePixelRatio || 1);
  const [width, height] = [window.innerWidth, window.innerHeight];
  canvas.width = width * scale;
  canvas.height = height * scale;
  const pen = canvas.getContext("2d");
  pen.scale(scale, scale);
  const colors = ["#ffc933", "#ff6a4d", "#1f5eff", "#35b36b", "#8a5cf0"];
  const pieces = Array.from({ length: 110 }, (_, i) => ({
    x: width / 2 + (Math.random() - .5) * 120, y: height * .42,
    dx: (Math.random() - .5) * 15, dy: -Math.random() * 13 - 4,
    size: 6 + Math.random() * 7, turn: Math.random() * 6, spin: (Math.random() - .5) * .3, color: colors[i % colors.length]
  }));
  const start = performance.now();
  let last = start;
  const draw = now => {
    const step = Math.min(3, (now - last) / 16.7);
    last = now;
    pen.clearRect(0, 0, width, height);
    pen.globalAlpha = Math.max(0, Math.min(1, (2400 - (now - start)) / 600));
    for (const piece of pieces) {
      piece.dy += .36 * step; piece.dx *= .985;
      piece.x += piece.dx * step; piece.y += piece.dy * step; piece.turn += piece.spin * step;
      pen.save();
      pen.translate(piece.x, piece.y);
      pen.rotate(piece.turn);
      pen.fillStyle = piece.color;
      pen.fillRect(-piece.size / 2, -piece.size / 3, piece.size, piece.size * .66);
      pen.restore();
    }
    if (now - start < 2400) window.requestAnimationFrame(draw);
    else canvas.remove();
  };
  window.requestAnimationFrame(draw);
}

// Restarts a CSS animation, such as the shake after a wrong answer.
export function replay(element, className) {
  element.classList.remove(className);
  void element.offsetWidth; // Makes the browser notice that the class was removed.
  element.classList.add(className);
}

/* ==================== 3. Sound effects ==================== */

let audio = null;
let soundOn = true;
export function setSound(on) { soundOn = on; }

// Each sound is a few notes: [pitch, when it starts, how long it lasts].
const TUNES = {
  correct: [[660, 0, .1], [880, .09, .16]],
  wrong: [[220, 0, .16], [196, .12, .2]],
  finish: [[523, 0, .12], [659, .1, .12], [784, .2, .12], [1047, .3, .3]],
  build: [[180, 0, .08], [360, .07, .12]],
  tap: [[520, 0, .04]]
};
export function playSound(name) {
  if (!soundOn || !TUNES[name]) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume();
    for (const [pitch, delay, length] of TUNES[name]) {
      const note = audio.createOscillator();
      const volume = audio.createGain();
      const start = audio.currentTime + delay;
      note.type = name === "wrong" ? "sine" : "triangle";
      note.frequency.value = pitch;
      volume.gain.setValueAtTime(.09, start);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + length);
      note.connect(volume).connect(audio.destination);
      note.start(start);
      note.stop(start + length);
    }
  } catch { /* Sound is a bonus, so the page carries on without it. */ }
}

/* ==================== 4. Code coloring and the editor ==================== */

const WORDS = {
  JavaScript: "const let var if else for while of return function break continue true false null undefined typeof",
  Python: "def return if elif else for while in not and or is True False None break continue pass",
  SQL: "select from where and or not order by asc desc join inner on group limit insert into values update set delete as distinct like between null is count sum avg min max"
};
const PATTERNS = {
  JavaScript: /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\.|[^`\\])*`?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)/g,
  Python: /(#[^\n]*)|([fF]?"(?:\\.|[^"\\\n])*"?|[fF]?'(?:\\.|[^'\\\n])*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)/g,
  SQL: /(--[^\n]*)|('(?:[^'\n])*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)/g
};
const paint = (kind, text) => `<span class="tok-${kind}">${escapeHtml(text)}</span>`;

function colorWith(source, language) {
  const words = new Set(WORDS[language].split(" "));
  let html = "";
  let last = 0;
  for (const match of source.matchAll(PATTERNS[language])) {
    html += escapeHtml(source.slice(last, match.index));
    last = match.index + match[0].length;
    const [text, comment, string, number, word] = match;
    if (comment) html += paint("comment", text);
    else if (string) html += paint("string", text);
    else if (number) html += paint("number", text);
    else if (words.has(language === "SQL" ? word.toLowerCase() : word)) html += paint("keyword", text);
    else if (/^\s*\(/.test(source.slice(last))) html += paint("call", text);
    else html += escapeHtml(text);
  }
  return html + escapeHtml(source.slice(last));
}

// Returns the code as HTML with each kind of word in its own color.
export function colorCode(source, language) {
  if (language === "Code Reading") return colorWith(source, "JavaScript");
  if (language !== "HTML & CSS") return colorWith(source, WORDS[language] ? language : "JavaScript");
  // HTML and CSS: color the tags, then the rules inside <style>.
  return source.split(/(<style[^>]*>[\s\S]*?(?:<\/style>|$))/i).map(part => {
    if (/^<style/i.test(part)) {
      const [, open, rules, close] = part.match(/^(<style[^>]*>)([\s\S]*?)(<\/style>)?$/i);
      return paint("keyword", open) + rules.replace(/(\/\*[\s\S]*?\*\/)|([\w-]+)(\s*:)([^;{}\n]*)(?=;|\n|\}|$)|([^{}:;]+)(?=\{)|([&<>])/g, (all, comment, property, colon, value, selector) =>
        comment ? paint("comment", comment) : property ? paint("call", property) + colon + paint("string", value) : selector ? paint("number", selector) : escapeHtml(all)) + (close ? paint("keyword", close) : "");
    }
    return part.split(/(<!--[\s\S]*?(?:-->|$)|<\/?[A-Za-z][^>]*>?)/).map(piece => {
      if (piece.startsWith("<!--")) return paint("comment", piece);
      if (!/^<\/?[A-Za-z]/.test(piece)) return escapeHtml(piece);
      const [, tag, rest] = piece.match(/^(<\/?[\w-]+)([\s\S]*)$/);
      return paint("keyword", tag) + rest.split(/("[^"]*"?|'[^']*'?)/).map(bit => (/^["']/.test(bit) ? paint("string", bit) : /^\s*\/?>$/.test(bit) ? paint("keyword", bit) : paint("call", bit))).join("");
    }).join("");
  }).join("");
}

// A block of code that is for reading only.
export function codeBlock(source, language) {
  return `<pre class="code-block" tabindex="0"><code>${colorCode(source, language)}</code></pre>`;
}

/*
  Turns an empty box into a code editor. A see-through <textarea> lies exactly on
  top of a colored copy of the same text, so typing feels normal but looks colorful.
*/
export function createEditor(box, { code, language, label, onChange = () => {}, onRun = () => {} }) {
  box.classList.add("editor");
  box.innerHTML = `<div class="editor-lines" aria-hidden="true"></div>
    <div class="editor-stack"><div class="editor-mark" hidden></div><pre aria-hidden="true"><code></code></pre>
    <textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" maxlength="20000" aria-label="${escapeHtml(label)}"></textarea></div>`;
  const area = box.querySelector("textarea");
  const copy = box.querySelector("code");
  const lines = box.querySelector(".editor-lines");
  const mark = box.querySelector(".editor-mark");
  const indent = language === "Python" ? "    " : "  ";
  let count = 0;

  const paintAll = () => {
    copy.innerHTML = `${colorCode(area.value, language)}\n`;
    const total = area.value.split("\n").length;
    if (total !== count) { count = total; lines.textContent = Array.from({ length: total }, (_, i) => i + 1).join("\n"); }
  };
  // insertText keeps Undo working, which changing the value directly would not.
  const insert = text => { if (!document.execCommand("insertText", false, text)) { area.setRangeText(text, area.selectionStart, area.selectionEnd, "end"); area.dispatchEvent(new Event("input")); } };

  let leaving = false; // Escape, then Tab, moves on to the next button.
  area.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") { event.preventDefault(); onRun(); return; }
    if (event.key === "Escape") { leaving = true; return; }
    if (area.readOnly) return;
    if (event.key === "Tab" && !event.shiftKey && !leaving) { event.preventDefault(); insert(indent); }
    if (event.key === "Enter") {
      const line = area.value.slice(0, area.selectionStart).split("\n").at(-1);
      const extra = /[{:]\s*$/.test(line) ? indent : "";
      event.preventDefault();
      insert(`\n${line.match(/^\s*/)[0]}${extra}`);
    }
    leaving = false;
  });
  area.addEventListener("input", () => { mark.hidden = true; paintAll(); onChange(area.value); });
  area.value = code;
  paintAll();

  return {
    get value() { return area.value; },
    set value(text) { area.value = text; mark.hidden = true; paintAll(); onChange(text); },
    focus: () => area.focus({ preventScroll: true }),
    lock(on) { area.readOnly = on; box.classList.toggle("is-locked", on); },
    // Slides a colored bar to one line. "kind" is step or error.
    markLine(line, kind = "step") {
      mark.hidden = !line;
      if (!line) return;
      mark.className = `editor-mark is-${kind}`;
      mark.style.setProperty("--line-number", line - 1);
      const height = parseFloat(getComputedStyle(area).lineHeight);
      const top = (line - 1) * height;
      if (top < box.scrollTop || top > box.scrollTop + box.clientHeight - height * 2) box.scrollTop = top - box.clientHeight / 2;
    }
  };
}
