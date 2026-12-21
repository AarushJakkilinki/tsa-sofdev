import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import {
  runJavaScriptPractice,
  runPythonPractice,
  runSqlPractice
} from "./sandbox-engines.js";
import { lessonCatalog } from "./curriculum-data.js";

test("the sidebar keeps six primary destinations with grouped feature pages", () => {
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  const primaryNav = html.match(/<nav class="side-nav"[\s\S]*?<\/nav>/)?.[0] || "";
  assert.equal((primaryNav.match(/class="nav-item(?: active)?" data-page=/g) || []).length, 3,
    "only Home, Community, and Settings should be standalone primary links");
  assert.equal((primaryNav.match(/nav-group-toggle/g) || []).length, 3,
    "related learning, creation, and progress pages should be grouped");
  for (const destination of ["Learn", "Projects", "Playground", "Coding Games", "Your Town", "Achievements"]) {
    assert.match(primaryNav, new RegExp(`data-page="${destination}"`));
  }
  const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
  assert.match(css, /nav-submenu\[hidden\]\s*\{\s*display:\s*none;/,
    "collapsed navigation groups should remain hidden");
  assert.match(css, /grid-template-columns:\s*repeat\(6,\s*minmax\(0,\s*1fr\)\)/,
    "the mobile bottom navigation should fit all six primary destinations on one row");
  assert.match(css, /bottom:\s*calc\(100% \+ 20px\)/,
    "mobile submenus should open above the bottom navigation instead of pushing it into another row");
  assert.match(html, /class="skip-link" href="#mainContent"/,
    "keyboard users should have a skip link");
  assert.match(html, /<main class="main" id="mainContent" tabindex="-1">/,
    "the skip link should target the main landmark");
});

test("the project includes a source-code tour and human-readable naming guidance", () => {
  const tour = readFileSync(new URL("./CODE-TOUR.md", import.meta.url), "utf8");
  const readme = readFileSync(new URL("./README.md", import.meta.url), "utf8");
  for (const fileName of ["index.html", "style.css", "script.js", "curriculum-data.js", "projects.js", "sandbox-runner.js", "sandbox-engines.js", "server.js", "codeup.test.js"]) {
    assert.ok(tour.includes(fileName), `the source tour should explain ${fileName}`);
  }
  assert.match(readme, /descriptive names/);
  assert.match(readme, /CODE-TOUR\.md/);
});

test("the stylesheet uses defined design tokens", () => {
  const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
  const usedTokens = new Set([...css.matchAll(/var\((--[\w-]+)/g)].map(match => match[1]));
  const definedTokens = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map(match => match[1]));
  const missingTokens = [...usedTokens].filter(token => !definedTokens.has(token));
  assert.deepEqual(missingTokens, [], "every CSS custom property should have a definition");
});

test("the five learning paths contain eight complete lessons each", () => {
  assert.equal(Object.keys(lessonCatalog).length, 5);
  for (const [language, course] of Object.entries(lessonCatalog)) {
    assert.equal(course.lessons.length, 8, `${language} should contain eight lessons`);
    for (const lesson of course.lessons) {
      assert.ok(lesson.title && lesson.concept && lesson.code && lesson.question);
      assert.ok(Array.isArray(lesson.choices) && lesson.choices.length >= 2);
      assert.ok(Number.isInteger(lesson.answer) && lesson.answer >= 0 && lesson.answer < lesson.choices.length);
    }
  }
});

test("all five guided project examples pass their requirement checks", () => {
  const fakeWindow = {
    location: { port: "" },
    addEventListener() {},
    CodeUpSandboxEngines: { runJavaScriptPractice, runPythonPractice, runSqlPractice }
  };
  const fakeDocument = {
    getElementById: () => ({}),
    querySelector: () => null
  };
  class FakeMutationObserver { observe() {} }
  runInNewContext(readFileSync(new URL("./projects.js", import.meta.url), "utf8"), {
    window: fakeWindow,
    document: fakeDocument,
    MutationObserver: FakeMutationObserver
  });
  assert.equal(Object.keys(fakeWindow.codeUpProjects).length, 5);
  for (const [language, project] of Object.entries(fakeWindow.codeUpProjects)) {
    const completedExample = language === "JavaScript"
      ? `${project.starter}\n${project.hint}`
      : project.starter;
    assert.ok(project.run(completedExample), `${language} guided example should pass its project check`);
  }
});

test("beginner practice engines return output and reject unsupported code", () => {
  assert.equal(
    runJavaScriptPractice('let score = 2;\nscore += 3;\nconsole.log(score);'),
    "5"
  );
  assert.equal(
    runPythonPractice('name = "Avery"\nprint("Hello, " + name)'),
    "Hello, Avery"
  );
  assert.match(runSqlPractice("SELECT name FROM students;"), /Avery[\s\S]*Jordan/);
  assert.throws(() => runJavaScriptPractice("fetch('https://example.com')"), /supports variables/);
});

test("accounts, saved data, friendships, and sign-out work end to end", async () => {
  const directory = mkdtempSync(join(tmpdir(), "codeup-test-"));
  process.env.CODEUP_DB_PATH = join(directory, "codeup.sqlite");
  process.env.PORT = "0";
  process.env.HOST = "127.0.0.1";

  const { server, database } = await import(`./server.js?test=${Date.now()}`);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    for (const asset of ["index.html", "projects.js", "sandbox-runner.js", "sandbox-engines.js", "curriculum-data.js", "script.js"]) {
      const assetResponse = await fetch(`${baseUrl}/${asset}`);
      assert.equal(assetResponse.status, 200, `${asset} should be served`);
    }

    const privateRouteResponse = await fetch(`${baseUrl}/server.js`);
    assert.equal(privateRouteResponse.status, 404, "server source and database files must not be publicly served");

    const unauthenticatedState = await fetch(`${baseUrl}/api/state`);
    assert.equal(unauthenticatedState.status, 401, "private progress must require a signed-in account");

    const rejectedOriginResponse = await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: { Origin: "https://untrusted.example" }
    });
    assert.equal(rejectedOriginResponse.status, 403, "cross-site state changes must be rejected");

    const invalidBodyResponse = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://127.0.0.1:5500" },
      body: "null"
    });
    assert.equal(invalidBodyResponse.status, 400);

    const email = `learner_${Date.now()}@example.com`;
    const registerResponse = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://127.0.0.1:5500"
      },
      body: JSON.stringify({
        name: "Test Learner",
        username: `learner${String(Date.now()).slice(-8)}`,
        email,
        password: "TestingOnly123",
        goal: "JavaScript"
      })
    });
    if (!registerResponse.ok) {
      throw new Error(`Registration failed: ${registerResponse.status} ${await registerResponse.text()}`);
    }
    assert.equal(registerResponse.status, 201);
    assert.equal(registerResponse.headers.get("content-type")?.includes("application/json"), true);
    const registered = await registerResponse.json();
    assert.equal(registered.user.name, "Test Learner");

    const setCookie = registerResponse.headers.get("set-cookie") || "";
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Strict/i);
    const cookie = setCookie.split(";")[0];
    assert.ok(cookie);
    const meResponse = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: cookie, Origin: "http://127.0.0.1:5500" }
    });
    assert.equal(meResponse.status, 200);
    assert.equal((await meResponse.json()).user.name, "Test Learner");

    const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://127.0.0.1:5500"
      },
      body: JSON.stringify({ email, password: "TestingOnly123" })
    });
    assert.equal(loginResponse.status, 200);
    assert.equal((await loginResponse.json()).user.name, "Test Learner");
    const loginCookie = loginResponse.headers.get("set-cookie")?.split(";")[0];
    const signedInResponse = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: loginCookie, Origin: "http://127.0.0.1:5500" }
    });
    assert.equal((await signedInResponse.json()).user.username, registered.user.username);

    const stateResponse = await fetch(`${baseUrl}/api/state`, { headers: { Cookie: loginCookie } });
    assert.equal(stateResponse.status, 200);
    const state = await stateResponse.json();
    assert.equal(state.state.xp, 0);
    const savedStateResponse = await fetch(`${baseUrl}/api/state`, {
      method: "PUT", headers: { "Content-Type": "application/json", Cookie: loginCookie, Origin: "http://127.0.0.1:5500" },
      body: JSON.stringify({ state: { ...state.state, xp: 100, progress: { JavaScript: 1 } } })
    });
    assert.equal(savedStateResponse.status, 200);

    const snippetResponse = await fetch(`${baseUrl}/api/sandbox/snippets`, {
      method: "POST", headers: { "Content-Type": "application/json", Cookie: loginCookie, Origin: "http://127.0.0.1:5500" },
      body: JSON.stringify({ title: "Test snippet", language: "JavaScript", code: 'console.log("hello")' })
    });
    assert.equal(snippetResponse.status, 201);
    const snippetsResponse = await fetch(`${baseUrl}/api/sandbox/snippets`, { headers: { Cookie: loginCookie } });
    const savedSnippets = (await snippetsResponse.json()).snippets;
    assert.equal(savedSnippets.length, 1);
    const updateSnippetResponse = await fetch(`${baseUrl}/api/sandbox/snippets/${savedSnippets[0].id}`, {
      method: "PUT", headers: { "Content-Type": "application/json", Cookie: loginCookie, Origin: "http://127.0.0.1:5500" },
      body: JSON.stringify({ title: "Updated snippet", language: "JavaScript", code: "console.log(2)" })
    });
    assert.equal(updateSnippetResponse.status, 200);

    const secondEmail = `friend_${Date.now()}@example.com`;
    const secondRegister = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST", headers: { "Content-Type": "application/json", Origin: "http://127.0.0.1:5500" },
      body: JSON.stringify({ name: "Second Learner", username: `friend${String(Date.now()).slice(-8)}`, email: secondEmail, password: "TestingOnly456", goal: "Python" })
    });
    assert.equal(secondRegister.status, 201);
    const secondCookie = secondRegister.headers.get("set-cookie")?.split(";")[0];
    const secondUser = (await secondRegister.json()).user;
    const requestFriend = await fetch(`${baseUrl}/api/friend-requests`, {
      method: "POST", headers: { "Content-Type": "application/json", Cookie: loginCookie, Origin: "http://127.0.0.1:5500" },
      body: JSON.stringify({ username: secondUser.username })
    });
    assert.equal(requestFriend.status, 201);
    const incomingResponse = await fetch(`${baseUrl}/api/friends`, { headers: { Cookie: secondCookie } });
    const incoming = (await incomingResponse.json()).incoming;
    assert.equal(incoming.length, 1);
    const acceptFriend = await fetch(`${baseUrl}/api/friend-requests/${incoming[0].id}/respond`, {
      method: "POST", headers: { "Content-Type": "application/json", Cookie: secondCookie, Origin: "http://127.0.0.1:5500" },
      body: JSON.stringify({ status: "accepted" })
    });
    assert.equal(acceptFriend.status, 200);
    const friendsResponse = await fetch(`${baseUrl}/api/friends`, { headers: { Cookie: loginCookie } });
    assert.equal((await friendsResponse.json()).friends.length, 1);

    const removeFriend = await fetch(`${baseUrl}/api/friends/${secondUser.id}`, {
      method: "DELETE", headers: { Cookie: loginCookie, Origin: "http://127.0.0.1:5500" }
    });
    assert.equal(removeFriend.status, 200);
    const resendRequest = await fetch(`${baseUrl}/api/friend-requests`, {
      method: "POST", headers: { "Content-Type": "application/json", Cookie: loginCookie, Origin: "http://127.0.0.1:5500" },
      body: JSON.stringify({ username: secondUser.username })
    });
    assert.equal(resendRequest.status, 201);
    const secondIncoming = await fetch(`${baseUrl}/api/friends`, { headers: { Cookie: secondCookie } });
    const secondPending = (await secondIncoming.json()).incoming[0];
    const rejectRequest = await fetch(`${baseUrl}/api/friend-requests/${secondPending.id}/respond`, {
      method: "POST", headers: { "Content-Type": "application/json", Cookie: secondCookie, Origin: "http://127.0.0.1:5500" },
      body: JSON.stringify({ status: "rejected" })
    });
    assert.equal(rejectRequest.status, 200);
    const requestAgain = await fetch(`${baseUrl}/api/friend-requests`, {
      method: "POST", headers: { "Content-Type": "application/json", Cookie: loginCookie, Origin: "http://127.0.0.1:5500" },
      body: JSON.stringify({ username: secondUser.username })
    });
    assert.equal(requestAgain.status, 201, "a rejected request can be sent again");

    const logoutResponse = await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST", headers: { Cookie: loginCookie, Origin: "http://127.0.0.1:5500" }
    });
    assert.equal(logoutResponse.status, 200);
    const afterLogout = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: loginCookie } });
    assert.equal((await afterLogout.json()).user, null);
  } finally {
    await new Promise(resolve => server.close(resolve));
    database.close();
    rmSync(directory, { recursive: true, force: true });
  }
});
