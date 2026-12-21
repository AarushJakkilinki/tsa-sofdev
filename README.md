# CodeUp — Learn to Code. Build Your World.

CodeUp is a browser-based coding education platform built around short lessons, guided practice, projects, coding challenges, progress rewards, and a customizable learning town.

## Current feature set

### Learning Academy

- Five learning paths: JavaScript, HTML & CSS, Python, SQL, and Code Reading.
- Eight sequenced beginner lessons in each path (40 lessons total), with a lesson list, sequential unlocks, and saved completion progress.
- Every lesson includes a concept explanation, a readable example, and a multiple-choice knowledge check.
- Lessons unlock in order. Correct answers award 100 XP and 25 coins; progress is stored with the account.
- Course content is kept in `curriculum-data.js`, separate from page behavior so it can be reviewed and expanded.

### Practice and projects

- Code Playground with language-specific starter templates, private snippets, and guided local execution.
- HTML/CSS previews use a sandboxed iframe with a restrictive Content Security Policy.
- JavaScript, Python, and SQL practice tools are intentionally limited teaching interpreters. They are not full language runtimes and reject unsupported syntax rather than evaluating arbitrary code.
- Five guided projects across JavaScript, HTML/CSS, Python, SQL, and Code Reading include objectives, starter code, hints, and targeted requirement checks. They are beginner exercises, not a general-purpose automated grading system.
- Four interactive mini challenges: predict output, find the bug, logic check, and sequence puzzle. First-time clears award a one-time reward.

### Progress and community

- XP, coins, levels, sequential course completion, daily learning streaks, personal-best streaks, and a seven-day activity view.
- Eight achievement milestones based on lessons, projects, challenges, and town building.
- Existing town-building, friends, account/profile, and settings experiences are retained.
- Account data and progress are persisted in SQLite.

## Requirements

- Node.js 22.5 or newer (the server uses the built-in `node:sqlite` module).
- No third-party npm packages are required.

## Run locally

```bash
npm test
npm run check
npm start
```

Then open <http://127.0.0.1:5000>. On Windows, you can also double-click `START_CODEUP.bat` to launch the server and open the app.

The server binds to localhost by default. The SQLite database is created under `data/` when the server starts. Set `CODEUP_DB_PATH` to use a different database location, or set `HOST` and `PORT` to change the bind address and port.

## Project structure

```text
START_CODEUP.bat     Windows launcher
index.html            Main application shell, navigation, and account dialog
style.css             Visual system, page components, and responsive layouts
script.js             Navigation, rendering, state, rewards, and interaction logic
curriculum-data.js    Five tested course catalogs and their lesson content
projects.js           Starter project definitions and project completion flow
sandbox-runner.js     Browser interface for the practice engines
sandbox-engines.js    Restricted beginner teaching interpreters
server.js             Node HTTP API, authentication, and SQLite persistence
codeup.test.js        Curriculum, project, engine-safety, and API integration tests
TSA-ONE-PAGE-SUMMARY.md  Competition project overview
PRESENTATION-GUIDE.md   Suggested demonstration and judge Q&A guide
CODE-TOUR.md             Source-code walkthrough and naming conventions
```

## Code readability and organization

The source is organized by responsibility rather than compressed into a single file. Use descriptive names such as `lessonCatalog`, `completedLessons`, `matchingStudents`, and `renderTownPage`. Keep curriculum facts, page behavior, practice rules, and server persistence in their own files. Add short comments when a safety check or design decision would otherwise be easy to misunderstand. See [CODE-TOUR.md](CODE-TOUR.md) for a guided explanation of the source code.

## Safety and deployment notes

- Learner JavaScript and Python are not passed to `eval()` or `Function()` by the current practice engines.
- The SQL teaching runner accepts only a restricted read-only query against sample student data.
- The HTML preview is placed in a sandboxed iframe with a restrictive Content Security Policy.
- Project checks verify expected learning concepts; they do not run arbitrary submitted code on the server.
- The current server is intended for local development. Before public deployment, review authentication, session-cookie settings, CSRF protections, database backups, HTTPS, rate limits, logging, and an isolated execution service for any future full-language runner.
- Never run arbitrary learner code directly inside the main web server process.

## TSA project positioning

CodeUp's educational loop is: **learn one concept → inspect an example → answer a knowledge check → practice safely → complete a project → reflect on progress**. Games and town-building are supporting motivation features; the learning content and demonstrated skill progression remain the center of the product.

The project should be presented as a working educational prototype. Do not describe the restricted practice engines as production compilers or claim that every programming language feature is supported.

## GitHub Pages and guest mode

CodeUp can be explored on static hosting such as GitHub Pages without creating an account. When the server API is unavailable, the site automatically switches to guest mode: lessons, guided projects, browser-based coding activities, preferences, progress, and saved playground snippets remain available, with guest data stored locally in that browser. Friends and other server-backed community features require the Node.js server and an account. Guest progress is browser-local and does not sync between devices or browsers.

For the full account, friends, and shared-data experience, run the Node.js server with `npm start`. GitHub Pages cannot run `server.js` or SQLite.
