# School

**Status:** Active
**Date:** 2026-10-16
**Where:** `/school` (top navigation: School) · `content/school/index.html` · `app/school/route.ts`

## Purpose

One way into every class Victor takes at A School × Politecnico di Milano. Asked for 2026-10-16: "the platform for all classes. Call it School, not Coding, and you get a menu with different classes. A third class will be added for SQL."

## What it holds

A sober menu, in the style of the Git page, with one card per class:

- **Pandas**: Pandas & Data Manipulation, sessions 1 to 3. Opens `/pandas` ([spec](pandas-class.md)). First on the menu since 2026-11-11, above Statistics, both from this trimester. Its lessons are also a map of cities seen from above at `/pandas/city` ([spec](pandas-city.md)), linked from the class page.
- **Statistics**: Statistics & Probability for Data Science, lectures 1 to 6. Opens `/statistics` ([spec](statistics-class.md)). First on the menu, because the other classes are from last trimester (2026-11-05).
- **Python**: Python Fundamentals, Project 1 (`explorer.py`). Opens `/coding` ([spec](coding.md)).
- **Git**: MSE-DIM01-3. Opens `/git` ([spec](git-class.md)).
- **LLM Fundamentals**: Prompting & API Integration (MSE-ICL01-3), a summary of sessions 1 and 3. Opens `/llm-fundamentals` ([spec](llm-fundamentals-class.md)). First on the menu since 2026-12-16, the newest class.
- **SQL**: `/sql`, sessions 1 to 5 (since 2026-10-19, sessions 4 and 5 added the same day; see `docs/specs/sql-class.md`).

## Rules

- Signed-in only; logged-out visitors go to `/login?next=/school`.
- One self-contained page served by a route handler, like `/coding` and `/git`; no app shell.
- The top navigation has a single **School** link in place of the separate Coding and Git links.
- Every class page leads back: Python's top-left button and Git's first link read **← School** and go to `/school`. Python's button still shows only when the page is served from Colour Brain, since the same file is also published on its own.
- Each class keeps its own page and its own route; School only links to them.

## Dreams in Action

Not a class: the user's own writing, at `/dreams-in-action`, right after Statistics. See `docs/specs/dreams-in-action.md`.

## Adding a class

Give it its own page and route (as `/git`), then turn its card on the School page into a link. For SQL: `content/sql/index.html`, `app/sql/route.ts`, and the SQL card's `href="/sql"`.

## Day or night

School opens in a beige day mode and has a ☾ Night / ☀ Day button at the top. The choice is stored on the device as `school-theme` and shared with Python and Git, so every School page matches. It no longer follows the computer's dark mode (2026-10-17: "a beige, not black, mode for the overall school app").
