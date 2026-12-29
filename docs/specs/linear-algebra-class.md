# Linear Algebra: the class page

**Status:** Active
**Date:** 2026-12-27
**Route:** `/linear-algebra` (signed-in only; reached from School at `/school`, the grid and the life tree's Skills branch). Marks, notes and highlights go through `/api/coding/marks` and `/api/coding/notes`, under keys that start with `laf|`.

## Purpose

The study page for *Linear Algebra & Optimisation for AI* (MSE-ICL01-1, Albert School, Prof. Massimo Gengo, 2026-2027), beside LLM Fundamentals in the new trimester. Asked for on 2026-12-27:

> "can u take them for linear algebra for llms ? As a new class for this next trimester. With LLM fundamentals. In school cbrain"
> "Make sure u do the math clean and readable"

The source is Handout 1 (60 pages, five chapters). The PDFs themselves are not served.

## The page

One self-contained file, `content/linear-algebra/index.html`, on the LLM Fundamentals page's system ([spec](llm-fundamentals-class.md)): one lesson at a time, the notepad, Reflections, Focus, the timer, own boxes, the map. Its own storage (`laf|` keys, `laf-` local keys).

Five lessons, one per chapter: vectors and norms; matrices; dot products and cosine similarity; rank, determinant and inverse; eigenvalues, eigenvectors and PCA. Each has:

- **Notes** (opens first): the handout block by block in its own order, with every definition, theorem, example and solved exercise. Solutions, historical notes and side roads are folded.
- **Ideas**: the lesson in five ideas, in plain words, each linked to its block.
- **Code**: the NumPy sections, line by line, and the lab tasks.
- **Practice**: every "exercise to solve" of the handout, with a worked answer behind a tap.
- **Summary**, at the top (folded) and at the end.

A sixth tab, **Cheat sheet**, lists every rule and formula by topic, searchable, each with a link to its block.

## Examples (2026-12-29)

Asked: "put a pill where I can see examples with an actual matrix. A matrix that's not too complex, but enough to be a matrix so I understand the calculus for like normalization", and the same for what was highlighted in pink: the absolute-value norm, the maximum norm, the span, linear independence, and the notation $v^{(2)}$.

An **Example** pill on a Notes card opens a worked example: a small vector or matrix of real numbers, one calculation per line, and a check at the end. It is closed at first. The cards that already are an example in the handout do not get another. The three norms and normalisation use the same matrix, one norm per row, so the results can be compared. An example goes after the passage it explains, never inside one, so existing highlights stay where they are.

## Maths

- Every formula is LaTeX typeset by KaTeX (inlined in the page, with its fonts): real matrices, fractions, roots and norms, never plain-text approximations. Screen readers get MathML.
- A displayed formula that does not fit goes on to the next line between two statements or before an equals sign, never inside a matrix. Nothing scrolls sideways on a 390px phone.
- Drawings are SVG in the page's own colours, readable by day and by night, with the numbers of the example next to them.

## Highlights follow the account (2026-12-27)

Asked: "the highlights I do on one computer, do they also go to the other computer?" On this page they do. A highlight is saved in the account at once (one entry under `laf|hl|`, never shown in the notepad), and kept in the browser too. What is made or removed offline goes up at the next visit; a highlight removed on one device disappears on the others; coming back to an open tab brings in what changed elsewhere.

Since the same day the other class pages do the same (Python, SQL, Statistics, Pandas, LLMs, ML for Business, LLM Fundamentals), each under its own `<class>|hl|` keys. What each computer already held goes up at its next visit and the two lists become one; a passage highlighted on both is kept once, as the account has it. A highlight too long for one account entry (2,000 characters) stays in its browser. The code is one block, the same on every page (`app/school/highlights.test.ts`).

## Writing and building

The lessons are written in `content/linear-algebra/chapters/*.md` and built into the page by `scripts/laf-notes/build.py` (see its README).

## Later

- Handouts 2 (calculus and optimisation) and 3 (applications to AI) as further lessons, when they come.
