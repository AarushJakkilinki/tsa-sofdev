# CodeUp — Learn to Code. Build Your World.

CodeUp is a browser-based coding education platform built around short lessons, guided practice, projects, coding challenges, progress rewards, and a customizable learning town.

## Features

### Lessons

- Five paths with eight lessons each (40 lessons): JavaScript, HTML & CSS, Python, SQL, and Code Reading.
- Every lesson has four steps: **Learn** the idea, **Try it** by running an example, a **Quick check** question with an explanation, and **Your turn**, a coding challenge with a live checklist.
- Hints are always available. A worked solution appears after two tries.
- **Step through** runs JavaScript and Python one line at a time and shows how each variable changes.
- Error messages give the line number and are written for beginners.
- Lessons unlock in order. A new lesson earns 100 XP and 25 coins.

### Practice

- **Playground:** write JavaScript, HTML & CSS, Python, or SQL, load examples, and save code.
- **Five guided projects** with a checklist that updates as you type. A project earns 50 XP and 10 coins.
- **Four games:** Predict the Output, Find the Bug, Logic Check, and Sequence Puzzle. A first clear earns 25 XP and 5 coins.
- **Town Defense:** correct answers fire your towers at the bugs. The first win earns 40 XP and 15 coins.
- **Daily review:** five questions from finished lessons. Missed lesson questions come back sooner. The first review each day earns 20 XP and 5 coins.

### Progress

- A level every 500 XP, daily streaks, and 12 achievements.
- A town to build with coins. Buildings and defenses upgrade to level 3.
- Accounts, friends, and saved progress. Guests can use everything except friends.
- Light and dark themes, reduced motion, sound, keyboard support, and a phone layout.

## Requirements

- Node.js 22.13 or newer (the server uses the built-in `node:sqlite` module, which is available without an experimental flag from Node 22.13).
- Running locally needs no npm packages. The Vercel version uses one, `@vercel/blob`, which Vercel installs by itself.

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
style.css             Colors, layout, animation, dark theme, and phone layout
theme.js              Sets light or dark before the page is drawn
script.js             Starts the app, changes pages, and draws most pages
state.js              Progress, rewards, levels, daily review, and server requests
ui.js                 Icons, messages, confetti, sounds, and the code editor
town-art.js           The drawn town and its buildings
player.js             The full-screen player shared by lessons and games
lessons.js            Learning paths, lessons, and guided projects
games.js              The four games, Town Defense, and daily review
curriculum-data.js    The text, examples, quizzes, and challenges for 40 lessons
projects.js           The five guided projects and their checks
sandbox-runner.js     The code box with Run, Output, and Step through
sandbox-engines.js    Small, safe engines that run beginner code
account.js            Signs people up and in
server.js             Local Node HTTP API, authentication, and SQLite persistence
api/                  The same API for Vercel, using private Blob storage
vercel.json           Sends every /api/ address to api/index.js
codeup.test.js        Curriculum, project, engine-safety, and API integration tests
CODE-TOUR.md             Source-code walkthrough and naming conventions
```

## Code readability and organization

The source is organized by responsibility rather than compressed into a single file. Use descriptive names such as `lessonCatalog`, `completedLessons`, `matchingStudents`, and `renderTown`. Keep curriculum facts, page behavior, practice rules, and server persistence in their own files. Add short comments when a safety check or design decision would otherwise be easy to misunderstand. See [CODE-TOUR.md](CODE-TOUR.md) for a guided explanation of the source code.

## Safety and deployment notes

- Learner JavaScript and Python are not passed to `eval()` or `Function()` by the current practice engines.
- The SQL teaching runner accepts only a restricted read-only query against sample student data.
- The HTML preview is placed in a sandboxed iframe with a restrictive Content Security Policy.
- Project checks verify expected learning concepts; they do not run arbitrary submitted code on the server.
- The current server is intended for local development. Before public deployment, review authentication, session-cookie settings, CSRF protections, database backups, HTTPS, rate limits, logging, and an isolated execution service for any future full-language runner.
- Vercel applies baseline browser security headers: MIME sniffing protection, clickjacking protection, a strict referrer policy, a limited permissions policy, and HSTS.
- Never run arbitrary learner code directly inside the main web server process.

## TSA project positioning

CodeUp's educational loop is: **learn one concept → inspect an example → answer a knowledge check → practice safely → complete a project → reflect on progress**. Games and town-building are supporting motivation features; the learning content and demonstrated skill progression remain the center of the product.

The project should be presented as a working educational prototype. The practice engines run common beginner code, such as loops, functions, lists, and joins, but they do not support every language feature. Do not describe them as production compilers or claim that every programming language feature is supported.

## Put accounts online with Vercel

Vercel cannot keep a SQLite file, so the live site uses the code in `api/` with Vercel Blob, a private file store.

1. Push this project to GitHub so that Vercel deploys it.
2. In the Vercel project, open **Storage** and create a **Blob** store with **private** access, connected to the project.
3. Redeploy. The files are created the first time somebody signs up.

Accounts made on your own computer and accounts made on the live site are separate. Blob suits a class, club or demo. For a site with many users, move to a real database such as Postgres.

## GitHub Pages and guest mode

CodeUp can be explored on static hosting such as GitHub Pages without creating an account. When the server API is unavailable, the site automatically switches to guest mode: lessons, guided projects, browser-based coding activities, preferences, progress, and saved playground snippets remain available, with guest data stored locally in that browser. Friends and other server-backed community features require the Node.js server and an account. Guest progress is browser-local and does not sync between devices or browsers.

For the full account, friends, and shared-data experience, run the Node.js server with `npm start`. GitHub Pages cannot run `server.js` or SQLite.
