# CodeUp — Learn to Code. Build Your World.

**Project category:** Educational / Training Software  
**Purpose:** Help beginners learn foundational programming concepts through short lessons, guided practice, small projects, and motivating progress feedback.

## The problem

New programmers can struggle to connect explanations with practical experience. Long tutorials may feel intimidating, and learners often have few opportunities to check their understanding or see their progress.

## The solution

CodeUp is a browser-based learning platform that organizes beginner coding into a repeatable cycle: **learn one idea → inspect an example → answer a knowledge check → practice safely → complete a project → reflect on progress.**

The Learning Academy contains five paths—JavaScript, HTML & CSS, Python, SQL, and Code Reading—with eight sequenced lessons each. Lessons include an explanation, example code, and a knowledge check. Learners unlock lessons in order and receive progress feedback when they complete a milestone.

The Code Playground provides starter templates and private saved snippets. Its beginner JavaScript, Python, and SQL interpreters intentionally support a limited teaching subset; they are not full language runtimes. HTML/CSS practice is shown in a restricted preview. Five guided projects help learners apply concepts, while four short coding challenges offer additional practice.

## Engagement and progress

Learners earn XP and coins for first-time learning milestones. A personal dashboard tracks course progress, levels, daily activity, and streak records. Eight achievements recognize learning, projects, challenges, and town-building milestones. The optional town-building experience gives learners a visual way to celebrate their progress without replacing the educational content.

## Technology and data

CodeUp uses HTML, CSS, and browser JavaScript for its interface. A Node.js server provides account and application APIs, and SQLite stores account records, progress, and private code snippets. Passwords are stored as salted scrypt hashes. Learner code is not evaluated with `eval()` or `Function()` on the server; the practice engines reject unsupported syntax.

## Intended impact

CodeUp aims to make beginner programming feel approachable, structured, and hands-on. Its lessons, feedback, projects, and progress tracking are designed to help learners build confidence while developing skills they can explain and demonstrate.

## Current scope and limitations

This is a working educational prototype. The practice engines support beginner syntax rather than complete programming languages, and project checks verify specific learning requirements rather than grading arbitrary programs. The local server is intended for development and demonstration, not public production deployment without additional security and infrastructure work.
