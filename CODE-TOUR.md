# CodeUp code tour

A guide to what each file does and how they work together.

## The big picture

```
 Browser                        Server                       Database
+----------------------+      +------------------------+    +------------------+
| index.html  layout   |      | On your computer:      |    | SQLite file      |
| style.css   looks    | ---> |   server.js            | -> |   data/          |
| script.js   the app  | JSON |                        |    |                  |
| account.js  sign-in  | <--- | On Vercel:             |    | Private files    |
|                      |      |   api/index.js         | -> | (Vercel Blob)    |
+----------------------+      +------------------------+    +------------------+
```

The browser code is identical in both places. Only the server differs, because
Vercel cannot keep a SQLite file between visits.

## Files in the browser

| File | What it does |
| --- | --- |
| `index.html` | The page frame: menu, top bar and account form |
| `style.css` | Colors, spacing, animation, dark theme and phone layout |
| `theme.js` | Sets light or dark before anything is drawn |
| `script.js` | Starts the app, changes pages, and draws Home, Playground, Town, Achievements, Community and Settings |
| `state.js` | Holds progress, saves it, and works out rewards and levels |
| `ui.js` | Shared parts: icons, messages, confetti, sounds and the code editor |
| `town-art.js` | Draws the town and every building |
| `player.js` | The full-screen player that lessons and games share |
| `lessons.js` | The learning road, the four-step lesson and the projects |
| `games.js` | Four games, Town Defense and the daily review |
| `account.js` | Opens the account form, and signs people up or in |
| `curriculum-data.js` | The text, examples, quizzes and challenges for all 40 lessons |
| `projects.js` | The five guided projects and their checks |
| `sandbox-engines.js` | Small, safe engines that run JavaScript, Python and SQL |
| `sandbox-runner.js` | The code box: Run, Output and Step through |

## Files on the server

| File | What it does |
| --- | --- |
| `server.js` | The local server: pages, accounts, friends and progress |
| `api/index.js` | The Vercel front door: matches each address to a function |
| `api/_lib/accounts.js` | Sign up, sign in, sign out, profile and progress |
| `api/_lib/friends.js` | Send, accept, decline and remove friends |
| `api/_lib/snippets.js` | Playground code saved to an account |
| `api/_lib/security.js` | Password hashing, cookies and limits on guessing |
| `api/_lib/storage.js` | Reads and safely saves the private files |
| `api/_lib/http.js` | Reads requests and sends replies |
| `codeup.test.js` | Automatic checks. Run them with `npm test` |

## Follow one line of learner code

1. The learner presses **Run**, and `sandbox-runner.js` sends the text to `runCode`.
2. `sandbox-engines.js` splits the text into small pieces called tokens.
3. It builds a tree that shows which piece belongs to which.
4. It walks the tree and does what each part says. It never uses `eval`.
5. A step limit stops a loop that never ends.
6. **Step through** uses the notes taken on the way: the line and the variables.

## Follow one lesson

1. `lessons.js` reads the lesson from `lessonCatalog` and opens the player.
2. A wrong quiz answer is remembered, so daily review can ask it again.
3. The challenge is checked by running the code and comparing its output.
4. `completeLesson` in `state.js` adds the reward once and saves it.

## Follow one sign-up

1. A guest clicks **Sign up**, and `account.js` shows the form.
2. `account.js` sends the form to `/api/auth/register`.
3. The server checks every value again, because the page can be bypassed.
4. The password is hashed with a random salt. Only the hash is saved.
5. The server creates a random sign-in token and puts it in a cookie.
6. `account.js` copies any guest progress into the new account.
7. The page reloads. `script.js` asks `/api/auth/me` who is signed in.

## Follow one friend request

1. `renderCommunity` in `script.js` sends a username to `/api/friend-requests`.
2. The server finds the person and saves a row marked `pending`.
3. The other person sees it the next time they open **Community**.
4. Accepting changes the row to `accepted`. Then both people see each other.
5. Removing a friend deletes the row, so it disappears for both.

## Naming

Names say what a thing holds or does, such as `lessonCatalog`,
`renderCommunity` and `sendRequest`. Functions start with a verb.
