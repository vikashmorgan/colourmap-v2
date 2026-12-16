# LLM Fundamentals: the summary page

**Status:** Active
**Date:** 2026-12-16
**Route:** `/llm-fundamentals` (signed-in only; reached from School at `/school`) · `content/llm-fundamentals/index.html` · `app/llm-fundamentals/route.ts`

## Purpose

A study summary for *LLM Fundamentals: Prompting & API Integration* (MSE-ICL01-3), sessions 1 and 3. Asked for on 2026-12-16:

> "Can u make a summary cream colour with ability to surligner and place it in school colour map."

("surligner": highlight.)

## The page

One self-contained file, served like `/sql` and `/statistics`. School's beige look (paper, cards, Georgia, ochre accents), day and night shared with every School page (`school-theme`).

- **Session 1 · How LLMs generate text**: the warm-up model trained overnight and its loss; tokens and what they cost; one step, a probability for every token (logits, softmax, greedy, hallucination); sampling with temperature and top-p; from text completer to assistant (chat template, three trainings, no memory); one prompt at three temperatures. The session on one page and six exam-style questions with folded answers.
- **Session 3 · Prompts you can measure**: the three hosted models and Monday's classifier again; the rubric first (format, correctness, cost per right answer, base rate); zero-shot as a specification (noise, JSON and the code fence, max_tokens and thinking); few-shot; chain-of-thought and thinking as a setting; the arena. The session on one page and six exam-style questions.
- Each part has cards, a *Watch out* box for the traps, *Say it* lines and *Don't mix up* lines. Every number is the one measured in class.
- A sticky row of section links at the top.

## Highlights

Select any text (a long-press on a phone), and a bar at the bottom of the screen offers four colours: yellow, green, blue, pink. A tap on a highlight selects it, to recolour or remove it. A selection may run over several paragraphs. The *Highlights* button (bottom right, with a count) opens a list of every highlight in page order, with a filter by colour, a link that scrolls to it, a remove button each, and *Clear all highlights*, which needs a second tap within four seconds.

Highlights are device-local study marks (like `llms-highlights` on the LLMs page), stored as `llmf-s1s3-highlights`: each one keeps the paragraph ids and character offsets it covers, so it is found again after a reload. Paragraph ids come from the page's order, so a later edit that inserts paragraphs above a highlight can move it.

## Back to School

When served at `/llm-fundamentals`, the course line starts with **← School**. The same file is also kept as a standalone page outside the app, where that link stays hidden.
