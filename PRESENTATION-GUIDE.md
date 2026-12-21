# CodeUp — TSA Demonstration Guide

## Suggested 5–7 minute walkthrough

1. **Introduce the problem (30–45 seconds).** Explain that CodeUp helps beginners move from reading about code to practicing it in small, understandable steps.
2. **Show the Learning Academy (1–2 minutes).** Open a learning path, point out the eight lessons, explain the sequential unlocks, and complete a knowledge check. Show the saved progress and reward feedback.
3. **Show the Code Playground (1 minute).** Switch languages, edit a starter example, run a supported exercise, and save a private snippet. Explain that the interpreters intentionally support a beginner subset rather than claiming to be full compilers.
4. **Show a guided project (1 minute).** Open the Project Library, choose a project, inspect its starter code and hint, then run the requirement check.
5. **Show Coding Games (45–60 seconds).** Complete one challenge and explain that first-time completion grants a one-time reward.
6. **Show progress and motivation (45–60 seconds).** Visit Achievements and Your Town. Explain that rewards reinforce learning milestones rather than replacing the lessons.
7. **Close with technical design (30 seconds).** Mention the browser interface, Node.js API, SQLite persistence, salted password hashing, and restricted practice interpreters.

## Questions to prepare for

- **What makes CodeUp educational?** Each learning path combines explanations, examples, knowledge checks, guided application, and visible progress.
- **Does it run every feature of JavaScript or Python?** No. The current practice interpreters intentionally support a limited beginner subset and reject unsupported syntax.
- **How is learner code handled?** It runs in the browser-side teaching engines or a restricted HTML preview; arbitrary submitted code is not executed by the main server.
- **How is progress saved?** The Node.js API stores account state and private snippets in SQLite.
- **What would you improve next?** Add more advanced lessons, expand the language runtimes using isolated execution services, improve automated project feedback, and conduct usability testing with beginner learners.

## Demonstration setup

- Use Node.js 22.5 or newer.
- Run `npm test` and `npm run check` before the presentation.
- Run `npm start` and open `http://127.0.0.1:5000`.
- Use a prepared demonstration account, or create one before the judges arrive.
- Keep a backup copy of the project folder and a short screen recording in case the presentation computer has network or browser issues.

This guide is a presentation aid, not a claim that CodeUp has been checked against an official TSA rubric. Review the current event rules and rubric separately before final submission.
