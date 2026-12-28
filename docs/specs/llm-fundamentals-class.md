# LLM Fundamentals: the class page

**Status:** Active
**Date:** 2026-12-17
**Route:** `/llm-fundamentals` (signed-in only; reached from School at `/school`, the grid and the life tree's Skills branch). Marks and notes go through `/api/coding/marks` and `/api/coding/notes`, under keys that start with `llf|`.

## Purpose

Victor's study page for *LLM Fundamentals: Prompting & API Integration* (MSE-ICL01-3, MSc AI & Entrepreneurship, Albert School, Leonardo Ciabattini): how a model writes text, prompts measured against a rubric, and an API client that survives errors and keeps the bill. Asked for on 2026-12-17:

> "create llm Project folder. a new class. LLM FUNDAMENTALS"
> "u have lesson 1 3 and 6 which u can call lesson A B and C"

The course files (zips of sessions 1, 3 and 6, the run PDFs, the get-ready handout and the project guidelines) are unzipped in Victor's `classes - ALBERTS/LLM FUNDAMENTALS` folder; nothing of them is served.

## The page

One self-contained file, `content/llm-fundamentals/index.html`, built on the ML for Business page ([spec](ml-business-class.md)): one lesson at a time, Practice with answers, the folded Summary, the notepad, Reflections, Focus and the timer, own boxes and "Your questions and notes" under the exercises. Its own storage (`llf|` keys, `llf-` local keys).

The course has no slides ("the notebooks are the textbook"), so the two tabs of each lesson are **Ideas** (in plain words, no code) and **Code** (the notebook's code, the file you work on, and the lesson's place in the project). Lessons are labelled A, B, C; internally they are sessions 1 to 3, the project 4. The page opens on the latest lesson.

1. **Lesson A · How LLMs generate text** (session 1, 14 Dec). Tokens and their cost, one step as a probability for every token, the loop, hallucination, temperature and top-p, the chat template, three trainings, no memory; the hand-in cell.
2. **Lesson B · Prompts you can measure** (session 3, 16 Dec). The rubric first, the base rate, noise, zero-shot as a specification, JSON and the code fence, few-shot on two models, chain-of-thought and thinking tokens, the arena.
3. **Lesson C · From a prompt to a client** (session 6, 17 Dec). The request and response, three dialects, the SDK's defaults, where the key lives, errors to retry or fix, exponential backoff and Retry-After, stacked retries, the log and the trace; building `llm_client.py` against `check_client.py`.
4. **Project · the Prompt-Engineering Toolbox**, from the guidelines: the pieces and their weights, the six checks for the size of a use case, the four example projects, each piece with a link to the lesson that teaches it, the calendar and the exam.

Every number is the notebook's own (measured by the teacher on 14 and 15 December 2026).

## Later

- Sessions of January (failure modes and embeddings, prompt structuring, agents) as lessons D onwards, when their notebooks come.
- Charts (lesson charts rule) for temperature, top-p and backoff.

## The 5 ideas (2026-12-17)

Asked: "u think it is a lot per lesson ?". Each lesson's Ideas tab now opens with **The 5 ideas**: five short cards that carry the whole lesson, each with a link to the card that explains it. Every other Ideas part waits in one closed fold, **Go deeper**, which opens by itself when a link, the map or the notepad leads into it. Three pairs of cards that said the same thing were merged.

## Clearer ideas, code examples, phone highlights (2026-12-17)

- The 5 ideas are written in full sentences, every technical word explained in passing ("rather a bit too much than short and confusing").
- 14 of them end with a short **In code** example (field `ex`, optional `exLabel`): the request with its four parts numbered, the retry check, the backoff loop, a row of `logs/calls.csv`, and so on. Comments sit on their own line so the code reads on a phone; a long line scrolls sideways. The Ideas tab now reads "In plain words, with small code examples".
- On a phone (touch screen or narrower than 700px) the highlight bar sits at the bottom of the screen, away from the phone's copy menu, with finger-sized dots (46px). Same on LLMs, ML for Business, Pandas, SQL and Statistics.
- The Go deeper cards of lessons A, B and C (54 cards) are rewritten the same way: full sentences, terms explained where they first appear, list items as a title then the explanation, and a short code example wherever the idea has code ("that kind of language not clear").

## The Notebook tab (2026-12-19)

Asked: "do the classes … as close to the pdfs or vscode notebooks as u can but making them block by blocks". Each lesson now opens on a third tab, **Notebook**: the course notebook in its own order and words. Each `##` heading is a part, each `###` heading (Intuition, Formalization, Code, Pitfalls, Takeaways, each Exercise) a block, with the code cells as written and, under each, the output printed in the run PDF; the three charts of session 1 are images in `public/llf-nb/`. Maths is typeset from the notebooks' LaTeX; solutions stay folded ("Solution, try first"). Blocks have the usual dots, questions and highlights. Ideas (the 5 ideas, then Go deeper) and Code stay as the other two tabs. Generated by `scripts/llf-notebook/` (see its README); the "Table of contents" and "Break" sections are left out.

## School: This week and Old lessons (2026-12-19)

Asked: "make all lessons before the new ones added this week be part of an old lessons category". The School page shows this week's class (LLM Fundamentals) under **This week**, and the eight earlier classes inside one closed **Old lessons** fold, which remembers whether it was left open.

2026-12-27: the heading is now **This trimester**, with [Linear Algebra](linear-algebra-class.md) beside LLM Fundamentals.
