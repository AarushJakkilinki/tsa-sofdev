import test from "node:test";
import assert from "node:assert/strict";

// state.js normally runs in a browser. These small stand-ins let the reward
// rules run in Node without installing a browser or changing production code.
const saved = new Map();
globalThis.window = { location: { port: "" } };
globalThis.document = {
  documentElement: {
    classList: {
      contains: () => false,
      toggle: () => {}
    }
  }
};
globalThis.localStorage = {
  getItem: key => saved.has(key) ? saved.get(key) : null,
  setItem: (key, value) => saved.set(key, String(value)),
  removeItem: key => saved.delete(key),
  clear: () => saved.clear()
};

const state = await import("./state.js?reward-tests");

async function resetProgress() {
  saved.clear();
  state.app.guest = true;
  await state.loadState();
}

test("completion rewards are granted once when actions happen at the same time", async () => {
  await resetProgress();

  const lessonRewards = await Promise.all([
    state.completeLesson("JavaScript", 0),
    state.completeLesson("JavaScript", 0)
  ]);
  assert.equal(lessonRewards.filter(Boolean).length, 1);
  assert.equal(state.lessonsDone("JavaScript"), 1);
  assert.equal(state.app.state.xp, 100);
  assert.equal(state.app.state.currency, 25);
  assert.equal(await state.completeLesson("JavaScript", 0), null);

  const projectRewards = await Promise.all([
    state.completeProject("JavaScript"),
    state.completeProject("JavaScript")
  ]);
  assert.equal(projectRewards.filter(Boolean).length, 1);
  assert.equal(state.app.state.xp, 150);
  assert.equal(state.app.state.currency, 35);

  const gameRewards = await Promise.all([
    state.completeGame("predict"),
    state.completeGame("predict")
  ]);
  assert.equal(gameRewards.filter(Boolean).length, 1);
  assert.equal(state.app.state.xp, 175);
  assert.equal(state.app.state.currency, 40);
});

test("lesson completion rejects invalid paths and skipping ahead", async () => {
  await resetProgress();
  await assert.rejects(state.completeLesson("Ruby", 0), /lesson does not exist/i);
  await assert.rejects(state.completeLesson("JavaScript", 1), /in order/i);
  assert.equal(state.app.state.xp, 0);
  assert.equal(state.lessonsDone("JavaScript"), 0);
});

test("daily review gives its first-of-day reward only once", async () => {
  await resetProgress();
  const answers = [{ id: "JavaScript:0", correct: false }];
  const rewards = await Promise.all([
    state.finishReview(answers),
    state.finishReview(answers)
  ]);
  assert.equal(rewards.filter(Boolean).length, 1);
  assert.equal(state.app.state.xp, 20);
  assert.equal(state.app.state.currency, 5);
  assert.equal(state.app.state.review.count, 1);
  assert.equal(state.app.state.review.lastDate, state.dateKey());
  assert.equal(state.app.state.review.missed["JavaScript:0"], 2);
});

test("game rewards only accept known challenge IDs and non-negative amounts", async () => {
  await resetProgress();
  await assert.rejects(state.completeGame("made-up-game"), /does not exist/i);
  await assert.rejects(state.completeGame("predict", -10, 5), /not valid/i);
  assert.equal(state.app.state.xp, 0);
});
