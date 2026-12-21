# CodeUp changelog

## Full learning-platform build

- Expanded five starter paths into 40 sequenced lessons with concept explanations, examples, and knowledge checks.
- Moved course material into a dedicated, tested `curriculum-data.js` module.
- Added Learning Academy, Code Playground, Coding Games, Project Library, and Achievements navigation destinations.
- Added four playable coding challenges and five guided projects with requirement checks.
- Added progress-based XP/coin rewards, unlockable lessons, achievement tracking, and daily learning streaks.
- Added responsive layouts and dark-mode styles for the new academy and feature pages.
- Updated the static server allowlist to serve the course data module.
- Expanded automated tests to verify curriculum structure and static delivery.

## Foundation reliability pass

- Fixed the test import path and separated the restricted practice engines from their browser runner.
- Removed a duplicate JavaScript project definition that overwrote the original.
- Re-queried project feedback elements after lesson completion redraws the learning view.
- Added syntax checks, setup notes, and development/safety documentation.


## December 21, 2026 — Curriculum and navigation completion

- Connected the five complete course catalogs to the Learning Academy (40 lessons total).
- Added sequential lesson unlocking, lesson selection, progress bars, and per-lesson rewards.
- Implemented Project Library, four playable coding challenges, and an eight-milestone Achievements page.
- Expanded guided projects to JavaScript, HTML/CSS, Python, SQL, and Code Reading.
- Added daily activity tracking and personal-best streak display.
- Hardened malformed JSON and cookie parsing, and expanded integration tests to cover curriculum, account sessions, saved state, and private snippets.

## Final quality and packaging pass

- Consolidated the sidebar into six primary destinations with three expandable groups to reduce visual clutter.
- Enforced upright typography throughout the interface and tightened sidebar spacing.
- Added regression coverage for grouped navigation, private API access, cross-origin write rejection, and secure session-cookie attributes.
- Re-ran the complete syntax and integration suites successfully before packaging.


## December 21, 2026 — Final usability and accessibility pass

- Fixed the mobile navigation so all six primary destinations fit on one bottom row and grouped submenus open above it.
- Added a keyboard skip link to the main content and regression checks for the mobile navigation layout.
- Tightened the mobile account form and mini-project card layout to reduce awkward wrapping.
- Added a source-code tour and explicit naming/organization guidance for student maintainers.
- Fixed an undefined CSS border token and added a regression check for missing design tokens.
- Verified the browser flow for account loading, lesson completion, all five projects, playground execution, all four challenges, achievements, town, and settings with no page errors.
