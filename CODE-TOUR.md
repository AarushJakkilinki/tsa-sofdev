# CodeUp source-code tour

This guide explains where the main parts of CodeUp live and how they work together. The project is intentionally split into small, named files so a student or judge can follow the implementation without searching through one enormous script.

## Start with the page structure

- `index.html` defines the page landmarks, six primary navigation destinations, expandable navigation groups, dashboard cards, and account dialog. It contains the semantic structure, not the application rules.
- `style.css` owns the visual system: color tokens, spacing, cards, course layouts, town artwork, responsive breakpoints, dark mode, and focus states.
- `script.js` connects the interface to the API. It handles navigation, account state, lesson progression, rewards, the town, settings, friends, and page rendering.

## Follow a lesson from content to reward

1. `curriculum-data.js` stores the five learning paths. Each path has eight lessons, and each lesson contains a title, explanation, example, question, choices, and correct answer.
2. `script.js` turns those lesson records into the Learning Academy. It calculates which lesson is unlocked, displays the example, and renders the knowledge check.
3. When a learner answers correctly, `completeIntroLesson()` updates the course progress and reward totals.
4. `saveState()` sends the updated state to the API. The progress display is then refreshed so the learner sees the new XP, coins, level, streak, and course progress.

The course catalog is separate from page behavior so lesson writers can improve explanations without rewriting the navigation or reward system.

## Follow a guided project

- `projects.js` defines one project for each learning path: JavaScript, HTML/CSS, Python, SQL, and Code Reading.
- Each project has a descriptive title, goal, starter code, hint, and a small requirement check.
- The project panel is added to the Learning Academy when a language is selected. The check runs the relevant restricted practice engine or validates the expected HTML/CSS structure.
- A first successful completion records the project and awards its one-time reward.

These checks are teaching milestones, not a general-purpose grading engine. A learner should be able to explain what their code does, not just make a pattern match pass.

## Understand the practice tools

- `sandbox-runner.js` connects the editor controls to the practice engines and displays output.
- `sandbox-engines.js` contains the deliberately small JavaScript, Python, and SQL teaching interpreters.
- JavaScript and Python practice support a beginner subset such as variables, simple arithmetic updates, and output statements. SQL practice uses a small sample `students` table and read-only `SELECT` statements.
- HTML/CSS preview is placed in a sandboxed iframe with a restrictive Content Security Policy.

The interpreters do not execute arbitrary learner code with `eval()` or `Function()`. Unsupported syntax produces a helpful error instead of being passed to the main server for execution.

## Understand the server and saved data

- `server.js` provides the HTTP API, account registration and login, session handling, profile updates, friend requests, saved progress, and private code snippets.
- SQLite stores account records, password hashes, sessions, progress, and snippets. Passwords are stored as salted scrypt hashes; the browser receives a session cookie marked `HttpOnly` and `SameSite=Strict`.
- The browser calls the API through the small `apiRequest()` helper in `script.js`. That helper checks the response type and turns API errors into readable messages.
- `codeup.test.js` checks the curriculum shape, project examples, interpreter behavior, private routes, account sessions, saved state, and friend workflows.

## Naming and maintenance rules

Use names that describe the real job of a value or function. Examples include `lessonCatalog`, `completedLessons`, `matchingStudents`, `formatQueryResults`, and `renderTownPage`. Avoid vague names such as `tmp`, `thing`, `data2`, or unexplained abbreviations.

Keep these responsibilities separate:

- Curriculum facts belong in `curriculum-data.js`.
- Project instructions and project checks belong in `projects.js`.
- Page behavior belongs in `script.js`.
- Practice-language rules belong in `sandbox-engines.js`.
- Server and persistence rules belong in `server.js`.
- Visual appearance belongs in `style.css`.

When a function has a non-obvious safety boundary, explain why it exists in a short comment. Prefer small helpers with one clear responsibility over clever one-line expressions.

## Run the checks

```bash
npm run check
npm test
npm start
```

The automated tests are a useful regression check, not proof that every device, browser, or competition rubric has been covered. Test the actual demonstration flow on the presentation computer before the event.
